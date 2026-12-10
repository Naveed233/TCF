import { COURSES } from '../src/courses';
import { SCENARIOS, scenariosFor } from '../src/scenarios';

describe('scenarios', () => {
  it('every scenario starts at a real level of its course and has a unique id', () => {
    const ids = new Set<string>();
    for (const course of ['ja', 'es'] as const) {
      for (const s of SCENARIOS[course]) {
        expect(COURSES[course].levels.map((l) => l.id)).toContain(s.minLevel);
        expect(ids.has(s.id)).toBe(false);
        ids.add(s.id);
      }
    }
  });

  it('higher levels unlock more scenarios, never fewer', () => {
    const n3 = scenariosFor('ja', 'N3', COURSES.ja.levels).length;
    const n1 = scenariosFor('ja', 'N1', COURSES.ja.levels).length;
    expect(n3).toBeGreaterThan(0);
    expect(n1).toBe(SCENARIOS.ja.length);
    expect(scenariosFor('es', 'A1', COURSES.es.levels).map((s) => s.minLevel)).toEqual(['A1', 'A1']);
  });
});
