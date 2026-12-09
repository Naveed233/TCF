import { CRITERIA_IDS, type Feedback, type FeedbackSkill } from './feedback.ts';
import { scoreToNclc } from './nclc.ts';
import { RUBRIC } from './reference.ts';

/**
 * Overall band = the band most criteria fall in. If two or more bands tie for most,
 * use the lower median of all criterion bands (so one weak criterion can't sink a
 * mostly strong answer, and one strong criterion can't lift a weak one).
 */
export function overallBand(bands: readonly number[]): number {
  if (bands.length === 0) throw new RangeError('No criterion bands');
  for (const b of bands) {
    if (!Number.isInteger(b) || b < 1 || b > 5) throw new RangeError(`Band out of range: ${b}`);
  }
  const counts = new Map<number, number>();
  for (const b of bands) counts.set(b, (counts.get(b) ?? 0) + 1);
  const top = Math.max(...counts.values());
  const modes = [...counts.entries()].filter(([, n]) => n === top).map(([b]) => b);
  if (modes.length === 1) return modes[0]!;
  const sorted = [...bands].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)]!;
}

/** The weakest criterion is what to work on next. Ties go to the first in rubric order. */
export function priorityCriterion(skill: FeedbackSkill, criteria: Feedback['criteria']): string {
  let best: { id: string; band: number } | null = null;
  for (const id of CRITERIA_IDS[skill]) {
    const c = criteria.find((x) => x.id === id);
    if (!c) continue;
    if (best === null || c.band < best.band) best = { id: c.id, band: c.band };
  }
  if (!best) throw new Error('No matching criteria');
  return best.id;
}

export function bandInfo(band: number) {
  const info = RUBRIC.bands.find((b) => b.band === band);
  if (!info) throw new RangeError(`Unknown band ${band}`);
  return info;
}

/**
 * Estimated 0–20 score and NCLC for a band. Uses the bottom of the band's score range
 * (conservative), then the IRCC table, so the NCLC always comes from the same table.
 */
export function bandEstimate(skill: FeedbackSkill, band: number): { score: number; nclc: number | null; label: string } {
  const info = bandInfo(band);
  const score = info.score[0];
  return { score, nclc: scoreToNclc(skill, score), label: info.label };
}

export function criterionName(skill: FeedbackSkill, id: string): string {
  return RUBRIC.skills[skill].find((c) => c.id === id)?.name ?? id;
}

export function summarizeFeedback(skill: FeedbackSkill, feedback: Feedback) {
  const band = overallBand(feedback.criteria.map((c) => c.band));
  const priority = priorityCriterion(skill, feedback.criteria);
  return { band, priority, priorityName: criterionName(skill, priority), ...bandEstimate(skill, band) };
}
