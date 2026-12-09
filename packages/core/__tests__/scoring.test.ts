import { cefrForPosition, maxWeightedScore, MOCK_QUESTION_COUNT, mockBlueprint, pointsForPosition, weightedScore } from '../src/scoring';

describe('question weights', () => {
  it('sum to exactly the official maximum of 699', () => {
    expect(maxWeightedScore()).toBe(699);
  });
  it('cover 39 positions with no gaps', () => {
    expect(MOCK_QUESTION_COUNT).toBe(39);
    for (let p = 1; p <= 39; p++) expect(pointsForPosition(p)).toBeGreaterThan(0);
    expect(() => pointsForPosition(0)).toThrow(RangeError);
    expect(() => pointsForPosition(40)).toThrow(RangeError);
  });
  it('map positions to CEFR groups', () => {
    expect(cefrForPosition(1)).toBe('A1');
    expect(cefrForPosition(10)).toBe('A2');
    expect(cefrForPosition(11)).toBe('B1');
    expect(cefrForPosition(39)).toBe('C2');
  });
  it('blueprint counts add up to 39', () => {
    expect(mockBlueprint().reduce((n, g) => n + g.count, 0)).toBe(39);
  });
});

describe('weightedScore', () => {
  it('scores all-correct as 699 and all-wrong as 0', () => {
    expect(weightedScore(Array(39).fill(true))).toBe(699);
    expect(weightedScore(Array(39).fill(false))).toBe(0);
  });
  it('weights later questions more', () => {
    const first = Array(39).fill(false);
    first[0] = true;
    const last = Array(39).fill(false);
    last[38] = true;
    expect(weightedScore(first)).toBe(3);
    expect(weightedScore(last)).toBe(33);
  });
  it('rejects the wrong number of results', () => {
    expect(() => weightedScore(Array(38).fill(true))).toThrow(RangeError);
  });
});
