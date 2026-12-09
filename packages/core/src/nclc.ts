import { NCLC_TABLE, TEST_FORMAT } from './reference.ts';
import { SKILLS, type Skill, type SkillLevels } from './types.ts';

export function maxScore(skill: Skill): number {
  const section = TEST_FORMAT.sections.find((s) => s.skill === skill);
  if (!section) throw new Error(`No format entry for ${skill}`);
  return section.scoreMax;
}

/**
 * Converts an official-scale TCF Canada score to an NCLC level using the IRCC table.
 * Returns null below the lowest band (NCLC 4). Throws on scores outside the scale,
 * because a bad score is a bug upstream, not a level.
 */
export function scoreToNclc(skill: Skill, score: number): number | null {
  if (!Number.isInteger(score)) throw new RangeError(`${skill} score must be an integer, got ${score}`);
  const max = maxScore(skill);
  if (score < 0 || score > max) throw new RangeError(`${skill} score ${score} is outside 0–${max}`);
  for (const band of NCLC_TABLE.bands) {
    const [lo, hi] = band[skill];
    if (score >= lo && score <= hi) return band.nclc;
  }
  return null;
}

/** Lowest score that reaches the given NCLC level, or null if the table has no such band. */
export function minScoreFor(skill: Skill, nclc: number): number | null {
  const band = NCLC_TABLE.bands.find((b) => b.nclc === nclc);
  return band ? band[skill][0] : null;
}

/** Your overall level is your weakest skill. Unknown or below-table in any skill gives null. */
export function overallNclc(levels: SkillLevels): number | null {
  let min = Infinity;
  for (const skill of SKILLS) {
    const level = levels[skill];
    if (level === null || level === undefined) return null;
    min = Math.min(min, level);
  }
  return min;
}

export function bandStatus(nclc: number): 'verified' | 'secondary' | null {
  return NCLC_TABLE.bands.find((b) => b.nclc === nclc)?.status ?? null;
}
