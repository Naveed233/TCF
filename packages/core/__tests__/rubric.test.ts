import { CRITERIA_IDS, feedbackProblems, type Feedback } from '../src/feedback';
import { RUBRIC } from '../src/reference';
import { bandEstimate, overallBand, priorityCriterion, summarizeFeedback } from '../src/rubric';

const feedback = (bands: number[], skill: 'EE' | 'EO' = 'EE'): Feedback => ({
  criteria: CRITERIA_IDS[skill].map((id, i) => ({ id, band: bands[i]!, comment: 'c' })),
  errors: [],
  strengths: [],
  selfCorrectHint: 'h',
  improvedAnswer: 'Une réponse améliorée.',
  summary: 's',
});

describe('overallBand', () => {
  it('uses the band most criteria fall in', () => {
    expect(overallBand([3, 3, 2, 4])).toBe(3);
    expect(overallBand([5, 5, 5, 1])).toBe(5);
  });
  it('uses the lower median when bands tie', () => {
    expect(overallBand([2, 2, 3, 3])).toBe(2);
    expect(overallBand([1, 2, 3, 4])).toBe(2);
  });
  it('rejects invalid bands', () => {
    expect(() => overallBand([])).toThrow(RangeError);
    expect(() => overallBand([0, 3])).toThrow(RangeError);
    expect(() => overallBand([6])).toThrow(RangeError);
  });
});

describe('priorityCriterion', () => {
  it('picks the weakest criterion, first in rubric order on ties', () => {
    expect(priorityCriterion('EE', feedback([3, 2, 4, 2]).criteria)).toBe('organisation');
    expect(priorityCriterion('EO', feedback([3, 3, 3, 1], 'EO').criteria)).toBe('interaction');
  });
});

describe('bandEstimate', () => {
  it('maps each band to the bottom of its score range and the IRCC level', () => {
    expect(bandEstimate('EE', 1)).toEqual({ score: 4, nclc: 4, label: 'NCLC 4–5' });
    expect(bandEstimate('EE', 3)).toEqual({ score: 10, nclc: 7, label: 'NCLC 7' });
    expect(bandEstimate('EO', 5)).toEqual({ score: 14, nclc: 9, label: 'NCLC 9+' });
  });
  it('agrees with the rubric band labels for every band', () => {
    for (const b of RUBRIC.bands) expect(bandEstimate('EE', b.band).nclc).toBe(b.nclc);
  });
});

describe('rubric and feedback contract', () => {
  it('rubric criteria ids match the feedback contract', () => {
    for (const skill of ['EE', 'EO'] as const) {
      expect(RUBRIC.skills[skill].map((c) => c.id)).toEqual([...CRITERIA_IDS[skill]]);
    }
  });
  it('summarizes feedback deterministically', () => {
    expect(summarizeFeedback('EE', feedback([3, 3, 2, 3]))).toMatchObject({
      band: 3,
      priority: 'vocabulary',
      nclc: 7,
    });
  });
  it('reports wrong or missing criteria', () => {
    const f = feedback([3, 3, 3, 3]);
    expect(feedbackProblems('EE', f)).toEqual([]);
    expect(feedbackProblems('EO', f)).toHaveLength(1);
    expect(feedbackProblems('EE', { ...f, criteria: f.criteria.slice(0, 3) })).toHaveLength(1);
    expect(feedbackProblems('EE', { ...f, improvedAnswer: '  ' })).toEqual(['improvedAnswer is empty']);
  });
});
