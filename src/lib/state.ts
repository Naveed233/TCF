/**
 * V2 app state and pure reducer. Local-first: this is the source of truth on the device.
 * Several family members can share one device, so progress belongs to a learner profile.
 */
import { COURSES, type CourseId } from '@core/index';

export type Profile = {
  id: string;
  name: string;
  courseId: CourseId;
  levelId: string;
  createdAt: string;
};

/** One answered question (a listening item or a reading question), per learner. */
export type Result = { profileId: string; itemId: string; correct: boolean; at: string };

export type AppState = {
  version: 2;
  profiles: Profile[];
  activeProfileId: string | null;
  voiceOn: boolean;
  results: Result[];
};

export const initialState: AppState = { version: 2, profiles: [], activeProfileId: null, voiceOn: true, results: [] };

/** Keeps local storage small (web localStorage is ~5 MB). */
export const MAX_RESULTS = 3000;

export type Action =
  | { type: 'hydrate'; state: AppState }
  | { type: 'addProfile'; profile: Profile }
  | { type: 'switchProfile'; id: string }
  | { type: 'removeProfile'; id: string }
  | { type: 'setLevel'; profileId: string; levelId: string }
  | { type: 'setVoice'; on: boolean }
  | { type: 'recordResult'; result: Result }
  | { type: 'reset' };

export const MAX_PROFILES = 8;

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return action.state;
    case 'addProfile': {
      if (state.profiles.length >= MAX_PROFILES) return state;
      return { ...state, profiles: [...state.profiles, action.profile], activeProfileId: action.profile.id };
    }
    case 'switchProfile':
      return state.profiles.some((p) => p.id === action.id) ? { ...state, activeProfileId: action.id } : state;
    case 'removeProfile': {
      const profiles = state.profiles.filter((p) => p.id !== action.id);
      const activeProfileId = state.activeProfileId === action.id ? (profiles[0]?.id ?? null) : state.activeProfileId;
      return { ...state, profiles, activeProfileId, results: state.results.filter((r) => r.profileId !== action.id) };
    }
    case 'setLevel': {
      return {
        ...state,
        profiles: state.profiles.map((p) =>
          p.id === action.profileId && COURSES[p.courseId].levels.some((l) => l.id === action.levelId) ? { ...p, levelId: action.levelId } : p,
        ),
      };
    }
    case 'setVoice':
      return { ...state, voiceOn: action.on };
    case 'recordResult': {
      // The latest answer to an item replaces an earlier one for the same learner.
      const { profileId, itemId } = action.result;
      const rest = state.results.filter((r) => !(r.profileId === profileId && r.itemId === itemId));
      return { ...state, results: [...rest, action.result].slice(-MAX_RESULTS) };
    }
    case 'reset':
      return initialState;
  }
}

export function activeProfile(state: AppState): Profile | null {
  return state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0] ?? null;
}

/**
 * Accepts stored JSON from older or broken saves without crashing; drops invalid profiles.
 * A learner whose level no longer exists (a course changed) keeps their place and progress and
 * moves to the course's first level.
 */
export function migrate(raw: unknown): AppState {
  if (!raw || typeof raw !== 'object' || (raw as { version?: unknown }).version !== 2) return initialState;
  const r = raw as Partial<AppState>;
  const profiles = (Array.isArray(r.profiles) ? r.profiles : [])
    .filter((p): p is Profile => !!p && typeof p.id === 'string' && typeof p.name === 'string' && p.courseId in COURSES && typeof p.levelId === 'string')
    .map((p) => {
      const levels = COURSES[p.courseId].levels;
      return levels.some((l) => l.id === p.levelId) ? p : { ...p, levelId: levels[0]!.id };
    });
  const activeProfileId = profiles.some((p) => p.id === r.activeProfileId) ? r.activeProfileId! : (profiles[0]?.id ?? null);
  const ids = new Set(profiles.map((p) => p.id));
  const results = (Array.isArray(r.results) ? r.results : []).filter(
    (x): x is Result => !!x && ids.has(x.profileId) && typeof x.itemId === 'string' && typeof x.correct === 'boolean' && typeof x.at === 'string',
  );
  return { version: 2, profiles, activeProfileId, voiceOn: r.voiceOn !== false, results: results.slice(-MAX_RESULTS) };
}

/** This learner's latest result per item. */
export function resultsFor(state: AppState, profileId: string): Map<string, Result> {
  return new Map(state.results.filter((r) => r.profileId === profileId).map((r) => [r.itemId, r]));
}
