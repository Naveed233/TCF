import { COURSES } from '../src/courses';
import { LISTENING, listeningFor, shuffledOptions } from '../src/listening';

describe('V2 listening items', () => {
  it('each item is valid: real level, unique id, four distinct options, answer in range', () => {
    const ids = new Set<string>();
    for (const item of LISTENING) {
      expect(COURSES[item.course].levels.map((l) => l.id)).toContain(item.level);
      expect(item.id.startsWith(`${item.course}-`)).toBe(true);
      expect(ids.has(item.id)).toBe(false);
      ids.add(item.id);
      expect(new Set(item.options.map((o) => o.toLowerCase())).size).toBe(4);
      expect(item.answerIndex).toBeLessThan(4);
      expect(item.lines.length).toBeGreaterThan(0);
      for (const line of item.lines) expect(line.text.trim().length).toBeGreaterThan(0);
    }
  });

  it('every level of both courses has at least one item', () => {
    for (const course of ['ja', 'es'] as const) {
      for (const level of COURSES[course].levels) expect(listeningFor(course, level.id).length).toBeGreaterThan(0);
    }
  });

  it('shown answers are spread over positions, and the shuffle keeps the right answer', () => {
    const positions = LISTENING.map((i) => shuffledOptions(i).answerIndex);
    expect(new Set(positions).size).toBeGreaterThanOrEqual(3);
    for (const item of LISTENING) {
      const s = shuffledOptions(item);
      expect(s.options[s.answerIndex]).toBe(item.options[item.answerIndex]);
      expect([...s.options].sort()).toEqual([...item.options].sort());
      expect(shuffledOptions(item)).toEqual(s);
    }
  });
});
