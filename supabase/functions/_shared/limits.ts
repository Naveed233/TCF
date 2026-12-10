/** Model and per-user daily quotas for every AI endpoint (anonymous users included). */
export const MODEL = 'claude-opus-5-5';

export const DAILY_LIMITS = {
  'grade-writing': 10,
  'grade-speaking': 6,
  'examiner-turn': 150,
  /** Only cache misses count: each listening item is generated once, for everyone. */
  'listening-audio': 20,
  /** V2: AI conversation partner turns. */
  'partner-turn': 200,
} as const;

export type QuotaKind = keyof typeof DAILY_LIMITS;

/**
 * AI calls per UTC day for all users together. Anonymous accounts are free to create, so this,
 * not the per-user quota, is what bounds daily spend. Override with the AI_GLOBAL_DAILY_LIMIT
 * secret; 0 turns AI off for everyone.
 */
export const GLOBAL_DAILY_LIMIT_DEFAULT = 500;

/** Reads the AI_GLOBAL_DAILY_LIMIT secret: a whole number ≥ 0, else the default. */
export function globalDailyLimit(raw: string | undefined): number {
  if (raw === undefined || !/^\d+$/.test(raw.trim())) return GLOBAL_DAILY_LIMIT_DEFAULT;
  return Number(raw.trim());
}

export const MAX_TURNS = 60;
export const MAX_TURN_CHARS = 2000;
export const MAX_TEXT_CHARS = 4000;
