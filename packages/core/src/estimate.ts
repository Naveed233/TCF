import { overallNclc } from './nclc.ts';
import { type Skill, type SkillLevels } from './types.ts';

/** Speaking and writing are this app's focus, so they come first when skills tie or lack data. */
export const FOCUS_ORDER: readonly Skill[] = ['EO', 'EE', 'CE', 'CO'];

export const ESTIMATE = {
  /** Attempts considered per level (most recent). */
  window: 20,
  /** Minimum attempts at a level before it can count. */
  minAttempts: 6,
  /** Accuracy needed at a level to count as reached. */
  accuracy: 0.7,
  /** A mock result is preferred over practice data for this many days. */
  mockFreshDays: 30,
} as const;

export type McqAttempt = { targetNclc: number; correct: boolean; at: string };

/** Highest level with enough recent attempts at ≥70% accuracy, or null when there isn't enough data. */
export function practiceEstimate(attempts: readonly McqAttempt[]): number | null {
  const byLevel = new Map<number, McqAttempt[]>();
  for (const a of attempts) {
    const list = byLevel.get(a.targetNclc) ?? [];
    list.push(a);
    byLevel.set(a.targetNclc, list);
  }
  let best: number | null = null;
  for (const [level, list] of byLevel) {
    const recent = [...list].sort((x, y) => x.at.localeCompare(y.at)).slice(-ESTIMATE.window);
    if (recent.length < ESTIMATE.minAttempts) continue;
    const acc = recent.filter((a) => a.correct).length / recent.length;
    if (acc >= ESTIMATE.accuracy && (best === null || level > best)) best = level;
  }
  return best;
}

export type EstimateSource = 'mock' | 'practice' | 'ai-feedback' | 'placement' | 'none';
export type SkillEstimate = { nclc: number | null; source: EstimateSource; at: string | null };

export type EstimateInputs = {
  now: Date;
  mock?: { nclc: number | null; at: string } | null;
  practice?: { nclc: number | null; at: string } | null;
  feedback?: { nclc: number | null; at: string } | null;
  placement?: { nclc: number | null; at: string } | null;
};

/** Picks the most trustworthy recent signal: fresh mock > practice/AI feedback > placement. */
export function skillEstimate(input: EstimateInputs): SkillEstimate {
  const fresh = (at: string) => (input.now.getTime() - new Date(at).getTime()) / 86_400_000 <= ESTIMATE.mockFreshDays;
  if (input.mock && fresh(input.mock.at)) return { nclc: input.mock.nclc, source: 'mock', at: input.mock.at };
  if (input.practice?.nclc != null) return { nclc: input.practice.nclc, source: 'practice', at: input.practice.at };
  if (input.feedback?.nclc != null) return { nclc: input.feedback.nclc, source: 'ai-feedback', at: input.feedback.at };
  if (input.mock) return { nclc: input.mock.nclc, source: 'mock', at: input.mock.at };
  if (input.placement) return { nclc: input.placement.nclc, source: 'placement', at: input.placement.at };
  return { nclc: null, source: 'none', at: null };
}

export type NextAction = { skill: Skill; reason: 'no-data' | 'weakest' | 'below-target' | 'maintain' };

/**
 * The lowest skill decides eligibility, so always work on the weakest one.
 * Unknown skills come first (we can't plan without data). Ties follow FOCUS_ORDER.
 */
export function nextBestAction(levels: SkillLevels, target: number): NextAction {
  const unknown = FOCUS_ORDER.find((s) => levels[s] === null || levels[s] === undefined);
  if (unknown) return { skill: unknown, reason: 'no-data' };
  let weakest: Skill = FOCUS_ORDER[0]!;
  for (const s of FOCUS_ORDER) if ((levels[s] as number) < (levels[weakest] as number)) weakest = s;
  const overall = overallNclc(levels);
  if (overall !== null && overall >= target) return { skill: weakest, reason: 'maintain' };
  return { skill: weakest, reason: (levels[weakest] as number) < target ? 'below-target' : 'weakest' };
}
