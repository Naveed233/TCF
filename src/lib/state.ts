/**
 * App state shape and pure reducer. Local-first: this is the source of truth on the
 * device; Supabase receives copies when the backend is configured.
 */
import type { ExamTurn, Feedback, ReviewCard, SpeakingFeedback } from '@core/index';

export type WritingSubmission = {
  id: string;
  setId: string;
  task: 1 | 2 | 3;
  text: string;
  wordCount: number;
  createdAt: string;
  feedback: Feedback | null;
  model: string | null;
};

export type SpeakingSession = {
  id: string;
  mode: 'examiner' | 'solo';
  task: 1 | 2 | 3;
  promptId: string;
  profileId: string | null;
  turns: ExamTurn[];
  firedTwistIds: string[];
  challengesUsed: number;
  startedAt: string;
  endedAt: string | null;
  offline: boolean;
  recordings: { uri: string; at: string; step: string }[];
  feedback: SpeakingFeedback | null;
  model: string | null;
};

export type Attempt = {
  id: string;
  itemId: string;
  section: 'CE' | 'CO';
  targetNclc: number;
  chosenIndex: number;
  correct: boolean;
  mode: 'practice' | 'placement' | 'mock';
  at: string;
};

export type AppState = {
  version: 1;
  targetNclc: number;
  onboarded: boolean;
  drafts: Record<string, { text: string; updatedAt: string }>;
  writing: WritingSubmission[];
  speaking: SpeakingSession[];
  attempts: Attempt[];
  reviewCards: ReviewCard[];
  bookmarks: string[];
  favouritePhrases: string[];
  voiceOn: boolean;
};

export const initialState: AppState = {
  version: 1,
  targetNclc: 7,
  onboarded: false,
  drafts: {},
  writing: [],
  speaking: [],
  attempts: [],
  reviewCards: [],
  bookmarks: [],
  favouritePhrases: [],
  voiceOn: true,
};

export type Action =
  | { type: 'hydrate'; state: AppState }
  | { type: 'setTarget'; target: number }
  | { type: 'finishOnboarding'; target: number }
  | { type: 'saveDraft'; key: string; text: string; at: string }
  | { type: 'addWriting'; submission: WritingSubmission }
  | { type: 'upsertSession'; session: SpeakingSession }
  | { type: 'addAttempt'; attempt: Attempt }
  | { type: 'upsertCards'; cards: ReviewCard[] }
  | { type: 'toggleBookmark'; id: string }
  | { type: 'toggleFavouritePhrase'; id: string }
  | { type: 'setVoice'; on: boolean }
  | { type: 'reset' };

/** Caps keep AsyncStorage small (web localStorage is ~5 MB). */
export const LIMITS = { writing: 200, speaking: 100, attempts: 3000, cards: 2000 } as const;

function toggle(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return action.state;
    case 'setTarget':
      return { ...state, targetNclc: action.target };
    case 'finishOnboarding':
      return { ...state, targetNclc: action.target, onboarded: true };
    case 'saveDraft':
      return { ...state, drafts: { ...state.drafts, [action.key]: { text: action.text, updatedAt: action.at } } };
    case 'addWriting':
      return { ...state, writing: [action.submission, ...state.writing].slice(0, LIMITS.writing) };
    case 'upsertSession': {
      const rest = state.speaking.filter((s) => s.id !== action.session.id);
      return { ...state, speaking: [action.session, ...rest].slice(0, LIMITS.speaking) };
    }
    case 'addAttempt':
      return { ...state, attempts: [...state.attempts, action.attempt].slice(-LIMITS.attempts) };
    case 'upsertCards': {
      const byId = new Map(state.reviewCards.map((c) => [c.id, c]));
      for (const c of action.cards) byId.set(c.id, c);
      return { ...state, reviewCards: [...byId.values()].slice(-LIMITS.cards) };
    }
    case 'toggleBookmark':
      return { ...state, bookmarks: toggle(state.bookmarks, action.id) };
    case 'toggleFavouritePhrase':
      return { ...state, favouritePhrases: toggle(state.favouritePhrases, action.id) };
    case 'setVoice':
      return { ...state, voiceOn: action.on };
    case 'reset':
      return { ...initialState, onboarded: false };
  }
}

/** Accepts stored JSON from older or broken saves without crashing the app. */
export function migrate(raw: unknown): AppState {
  if (!raw || typeof raw !== 'object' || (raw as { version?: unknown }).version !== 1) return initialState;
  return { ...initialState, ...(raw as Partial<AppState>) } as AppState;
}

export function draftKey(setId: string, task: number): string {
  return `${setId}:${task}`;
}
