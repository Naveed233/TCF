import { maxScore, minScoreFor, overallNclc, scoreToNclc } from '../src/nclc';
import { NCLC_TABLE } from '../src/reference';
import { SKILLS } from '../src/types';

describe('scoreToNclc', () => {
  // Every band boundary from the IRCC table, both edges, plus the score just outside.
  const cases: [skill: 'CO' | 'CE' | 'EE' | 'EO', score: number, nclc: number | null][] = [
    ['CE', 341, null], ['CE', 342, 4], ['CE', 374, 4], ['CE', 375, 5], ['CE', 405, 5], ['CE', 406, 6],
    ['CE', 452, 6], ['CE', 453, 7], ['CE', 498, 7], ['CE', 499, 8], ['CE', 523, 8], ['CE', 524, 9],
    ['CE', 548, 9], ['CE', 549, 10], ['CE', 699, 10],
    ['CO', 330, null], ['CO', 331, 4], ['CO', 368, 4], ['CO', 369, 5], ['CO', 397, 5], ['CO', 398, 6],
    ['CO', 457, 6], ['CO', 458, 7], ['CO', 502, 7], ['CO', 503, 8], ['CO', 522, 8], ['CO', 523, 9],
    ['CO', 548, 9], ['CO', 549, 10], ['CO', 699, 10],
    ['EE', 3, null], ['EE', 4, 4], ['EE', 5, 4], ['EE', 6, 5], ['EE', 7, 6], ['EE', 9, 6], ['EE', 10, 7],
    ['EE', 11, 7], ['EE', 12, 8], ['EE', 13, 8], ['EE', 14, 9], ['EE', 15, 9], ['EE', 16, 10], ['EE', 20, 10],
    ['EO', 0, null], ['EO', 3, null], ['EO', 4, 4], ['EO', 6, 5], ['EO', 10, 7], ['EO', 11, 7], ['EO', 12, 8],
    ['EO', 16, 10], ['EO', 20, 10],
  ];

  it.each(cases)('%s %i → %p', (skill, score, nclc) => {
    expect(scoreToNclc(skill, score)).toBe(nclc);
  });

  it('rejects scores outside the official scale', () => {
    expect(() => scoreToNclc('CE', -1)).toThrow(RangeError);
    expect(() => scoreToNclc('CE', 700)).toThrow(RangeError);
    expect(() => scoreToNclc('EE', 21)).toThrow(RangeError);
  });

  it('rejects non-integer scores', () => {
    expect(() => scoreToNclc('EE', 10.5)).toThrow(RangeError);
    expect(() => scoreToNclc('CO', Number.NaN)).toThrow(RangeError);
  });

  it('has contiguous bands from NCLC 4 to the maximum score for every skill', () => {
    for (const skill of SKILLS) {
      const ranges = NCLC_TABLE.bands.map((b) => b[skill]).sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < ranges.length; i++) {
        expect(ranges[i]![0]).toBe(ranges[i - 1]![1] + 1);
      }
      expect(ranges[ranges.length - 1]![1]).toBe(maxScore(skill));
    }
  });
});

describe('minScoreFor', () => {
  it('returns the lowest score for a level', () => {
    expect(minScoreFor('CE', 7)).toBe(453);
    expect(minScoreFor('CO', 7)).toBe(458);
    expect(minScoreFor('EO', 7)).toBe(10);
  });
  it('returns null for levels outside the table', () => {
    expect(minScoreFor('CE', 3)).toBeNull();
  });
});

describe('overallNclc', () => {
  it('is the minimum of the four skills', () => {
    expect(overallNclc({ CO: 9, CE: 8, EE: 7, EO: 10 })).toBe(7);
  });
  it('is null when any skill is missing or below the table', () => {
    expect(overallNclc({ CO: 9, CE: 8, EE: 7 })).toBeNull();
    expect(overallNclc({ CO: 9, CE: 8, EE: 7, EO: null })).toBeNull();
  });
});
