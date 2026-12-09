import { nextBestAction, practiceEstimate, skillEstimate } from '../src/estimate';
import { dueCards, isDue, newReviewCard, reviewCard } from '../src/fsrs';
import { nextLevel, placementLevel } from '../src/mastery';
import { checkPrograms } from '../src/programs';

describe('nextLevel', () => {
  it('moves up after two sets at or above 80%', () => {
    expect(nextLevel(5, [0.6, 0.8, 0.9])).toEqual({ level: 6, change: 'up' });
  });
  it('steps back after two sets below 60%', () => {
    expect(nextLevel(5, [0.5, 0.4])).toEqual({ level: 4, change: 'down' });
  });
  it('stays otherwise, and respects the bounds', () => {
    expect(nextLevel(5, [0.9])).toEqual({ level: 5, change: 'stay' });
    expect(nextLevel(5, [0.5, 0.7])).toEqual({ level: 5, change: 'stay' });
    expect(nextLevel(10, [1, 1])).toEqual({ level: 10, change: 'stay' });
    expect(nextLevel(3, [0, 0])).toEqual({ level: 3, change: 'stay' });
  });
});

describe('placementLevel', () => {
  it('stops at the first level below 50%', () => {
    const answers = [
      { targetNclc: 4, correct: true }, { targetNclc: 4, correct: true },
      { targetNclc: 5, correct: true }, { targetNclc: 5, correct: false },
      { targetNclc: 6, correct: false }, { targetNclc: 6, correct: false },
      { targetNclc: 7, correct: true }, { targetNclc: 7, correct: true },
    ];
    expect(placementLevel(answers)).toBe(5);
  });
  it('returns the minimum level when nothing is passed', () => {
    expect(placementLevel([{ targetNclc: 4, correct: false }])).toBe(3);
  });
});

describe('practiceEstimate', () => {
  const at = (i: number) => new Date(2026, 0, 1, 0, i).toISOString();
  it('needs enough attempts', () => {
    expect(practiceEstimate([{ targetNclc: 6, correct: true, at: at(1) }])).toBeNull();
  });
  it('returns the highest level reached at 70%+', () => {
    const attempts = [
      ...Array.from({ length: 8 }, (_, i) => ({ targetNclc: 5, correct: true, at: at(i) })),
      ...Array.from({ length: 10 }, (_, i) => ({ targetNclc: 7, correct: i < 7, at: at(20 + i) })),
      ...Array.from({ length: 10 }, (_, i) => ({ targetNclc: 8, correct: i < 3, at: at(40 + i) })),
    ];
    expect(practiceEstimate(attempts)).toBe(7);
  });
});

describe('skillEstimate', () => {
  const now = new Date('2026-12-09T00:00:00Z');
  it('prefers a fresh mock', () => {
    expect(
      skillEstimate({ now, mock: { nclc: 6, at: '2026-12-01T00:00:00Z' }, practice: { nclc: 8, at: '2026-12-08T00:00:00Z' } }),
    ).toMatchObject({ nclc: 6, source: 'mock' });
  });
  it('falls back to practice when the mock is old', () => {
    expect(
      skillEstimate({ now, mock: { nclc: 6, at: '2026-09-01T00:00:00Z' }, practice: { nclc: 8, at: '2026-12-08T00:00:00Z' } }),
    ).toMatchObject({ nclc: 8, source: 'practice' });
  });
  it('reports none without data', () => {
    expect(skillEstimate({ now })).toEqual({ nclc: null, source: 'none', at: null });
  });
});

describe('nextBestAction', () => {
  it('asks for data first', () => {
    expect(nextBestAction({ CO: 7, CE: 7, EE: null, EO: 6 }, 7)).toEqual({ skill: 'EE', reason: 'no-data' });
  });
  it('starts with speaking, then writing, when nothing is known (app focus)', () => {
    expect(nextBestAction({}, 7)).toEqual({ skill: 'EO', reason: 'no-data' });
    expect(nextBestAction({ EO: 6 }, 7)).toEqual({ skill: 'EE', reason: 'no-data' });
  });
  it('breaks ties in focus order', () => {
    expect(nextBestAction({ CO: 6, CE: 6, EE: 6, EO: 6 }, 7)).toEqual({ skill: 'EO', reason: 'below-target' });
  });
  it('targets the weakest skill', () => {
    expect(nextBestAction({ CO: 7, CE: 8, EE: 6, EO: 5 }, 7)).toEqual({ skill: 'EO', reason: 'below-target' });
  });
  it('says maintain once every skill meets the target', () => {
    expect(nextBestAction({ CO: 8, CE: 8, EE: 7, EO: 9 }, 7)).toEqual({ skill: 'EE', reason: 'maintain' });
  });
});

describe('checkPrograms', () => {
  it('reports gaps per program', () => {
    const res = checkPrograms({ CO: 7, CE: 7, EE: 6, EO: 7 });
    const bonus = res.find((p) => p.id === 'ee-french-bonus')!;
    expect(bonus.met).toBe(false);
    expect(bonus.gaps).toEqual([{ skill: 'EE', need: 7, have: 6 }]);
    expect(res.find((p) => p.id === 'citizenship')!.met).toBe(true);
  });
});

describe('FSRS review cards', () => {
  const now = new Date('2026-12-09T10:00:00Z');
  it('new cards are due immediately', () => {
    const c = newReviewCard('item', 'ce-1', 'front', 'back', now);
    expect(c.id).toBe('item:ce-1');
    expect(isDue(c, now)).toBe(true);
  });
  it('a good review schedules the card in the future, an easy one further', () => {
    const c = newReviewCard('word', 'loyer', 'loyer', 'rent', now);
    const good = reviewCard(c, 'good', now);
    const easy = reviewCard(c, 'easy', now);
    expect(new Date(good.card.due).getTime()).toBeGreaterThan(now.getTime());
    expect(new Date(easy.card.due).getTime()).toBeGreaterThan(new Date(good.card.due).getTime());
    expect(isDue(good, now)).toBe(false);
    expect(good.card.reps).toBe(1);
  });
  it('survives a JSON round trip', () => {
    const c = reviewCard(newReviewCard('phrase', 'p1', 'f', 'b', now), 'good', now);
    const back = JSON.parse(JSON.stringify(c));
    expect(reviewCard(back, 'good', new Date(c.card.due)).card.reps).toBe(2);
  });
  it('lists due cards oldest first', () => {
    const a = newReviewCard('item', 'a', 'f', 'b', new Date('2026-12-01T00:00:00Z'));
    const b = newReviewCard('item', 'b', 'f', 'b', new Date('2026-11-01T00:00:00Z'));
    const later = reviewCard(newReviewCard('item', 'c', 'f', 'b', now), 'easy', now);
    expect(dueCards([a, later, b], now).map((c) => c.refId)).toEqual(['b', 'a']);
  });
});
