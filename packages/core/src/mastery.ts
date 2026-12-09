/**
 * Learning-path rules. These are teaching defaults, not exam facts, so they live in
 * code as named config (change here, tests follow).
 */
export const MASTERY = {
  setSize: 10,
  unlockAccuracy: 0.8,
  unlockConsecutiveSets: 2,
  stepBackAccuracy: 0.6,
  stepBackConsecutiveSets: 2,
  minLevel: 3,
  maxLevel: 10,
} as const;

export type LevelDecision = { level: number; change: 'up' | 'down' | 'stay' };

/** Next practice level from the accuracies (0–1) of recent sets at the current level, oldest first. */
export function nextLevel(current: number, recentSetAccuracies: readonly number[]): LevelDecision {
  const last = (n: number) => recentSetAccuracies.slice(-n);
  const up = last(MASTERY.unlockConsecutiveSets);
  if (
    up.length === MASTERY.unlockConsecutiveSets &&
    up.every((a) => a >= MASTERY.unlockAccuracy) &&
    current < MASTERY.maxLevel
  ) {
    return { level: current + 1, change: 'up' };
  }
  const down = last(MASTERY.stepBackConsecutiveSets);
  if (
    down.length === MASTERY.stepBackConsecutiveSets &&
    down.every((a) => a < MASTERY.stepBackAccuracy) &&
    current > MASTERY.minLevel
  ) {
    return { level: current - 1, change: 'down' };
  }
  return { level: current, change: 'stay' };
}

/**
 * Placement: walk up the levels and stop at the first level answered below 50%.
 * The estimate is the last level passed (MASTERY.minLevel if none).
 */
export function placementLevel(answers: readonly { targetNclc: number; correct: boolean }[]): number {
  const levels = [...new Set(answers.map((a) => a.targetNclc))].sort((a, b) => a - b);
  let passed: number = MASTERY.minLevel;
  for (const level of levels) {
    const atLevel = answers.filter((a) => a.targetNclc === level);
    const accuracy = atLevel.filter((a) => a.correct).length / atLevel.length;
    if (accuracy < 0.5) break;
    passed = level;
  }
  return passed;
}
