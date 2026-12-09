import { QUESTION_WEIGHTS } from './reference.ts';
import { CEFR_TO_NCLC, type Cefr } from './types.ts';

export const MOCK_QUESTION_COUNT = QUESTION_WEIGHTS.groups.reduce((n, g) => Math.max(n, g.to), 0);

/** Points for the question at a 1-based position in a CO or CE test. */
export function pointsForPosition(position: number): number {
  const group = QUESTION_WEIGHTS.groups.find((g) => position >= g.from && position <= g.to);
  if (!group) throw new RangeError(`No weight for question position ${position}`);
  return group.points;
}

export function cefrForPosition(position: number): Cefr {
  const group = QUESTION_WEIGHTS.groups.find((g) => position >= g.from && position <= g.to);
  if (!group) throw new RangeError(`No CEFR group for question position ${position}`);
  return group.cefr;
}

export function maxWeightedScore(): number {
  return QUESTION_WEIGHTS.groups.reduce((sum, g) => sum + (g.to - g.from + 1) * g.points, 0);
}

/**
 * Estimated official-scale score (0–699) for a full 39-question CO or CE mock.
 * results[i] is true when question i+1 was answered correctly. Unanswered = false.
 */
export function weightedScore(results: readonly boolean[]): number {
  if (results.length !== MOCK_QUESTION_COUNT) {
    throw new RangeError(`Expected ${MOCK_QUESTION_COUNT} results, got ${results.length}`);
  }
  return results.reduce((sum, correct, i) => sum + (correct ? pointsForPosition(i + 1) : 0), 0);
}

/** How many questions a mock needs at each CEFR level, from the weight groups. */
export function mockBlueprint(): { cefr: Cefr; count: number; nclc: readonly number[] }[] {
  return QUESTION_WEIGHTS.groups.map((g) => ({ cefr: g.cefr, count: g.to - g.from + 1, nclc: CEFR_TO_NCLC[g.cefr] }));
}
