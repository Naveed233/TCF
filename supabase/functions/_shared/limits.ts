/** Model and per-user daily quotas for every AI endpoint (anonymous users included). */
export const MODEL = 'claude-opus-5-5';

export const DAILY_LIMITS = {
  'grade-writing': 10,
  'grade-speaking': 6,
  'examiner-turn': 150,
} as const;

export type QuotaKind = keyof typeof DAILY_LIMITS;

export const MAX_TURNS = 60;
export const MAX_TURN_CHARS = 2000;
export const MAX_TEXT_CHARS = 4000;
