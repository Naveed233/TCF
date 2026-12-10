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

export type AppState = {
  version: 2;
  profiles: Profile[];
  activeProfileId: string | null;
  voiceOn: boolean;
};

export const initialState: AppState = { version: 2, profiles: [], activeProfileId: null, voiceOn: true };

export type Action =
  | { type: 'hydrate'; state: AppState }
  | { type: 'addProfile'; profile: Profile }
  | { type: 'switchProfile'; id: string }
  | { type: 'removeProfile'; id: string }
  | { type: 'setLevel'; profileId: string; levelId: string }
  | { type: 'setVoice'; on: boolean }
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
      return { ...state, profiles, activeProfileId };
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
    case 'reset':
      return initialState;
  }
}

export function activeProfile(state: AppState): Profile | null {
  return state.profiles.find((p) => p.id === state.activeProfileId) ?? state.profiles[0] ?? null;
}

/** Accepts stored JSON from older or broken saves without crashing; drops invalid profiles. */
export function migrate(raw: unknown): AppState {
  if (!raw || typeof raw !== 'object' || (raw as { version?: unknown }).version !== 2) return initialState;
  const r = raw as Partial<AppState>;
  const profiles = (Array.isArray(r.profiles) ? r.profiles : []).filter(
    (p): p is Profile =>
      !!p && typeof p.id === 'string' && typeof p.name === 'string' && p.courseId in COURSES &&
      COURSES[p.courseId].levels.some((l) => l.id === p.levelId),
  );
  const activeProfileId = profiles.some((p) => p.id === r.activeProfileId) ? r.activeProfileId! : (profiles[0]?.id ?? null);
  return { version: 2, profiles, activeProfileId, voiceOn: r.voiceOn !== false };
}
