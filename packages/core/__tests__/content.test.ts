import { CE_ITEMS, CO_ITEMS, contentProblems, EXAMINER_PROFILES, itemsFor, PHRASES, PRACTICE_LEVELS, SPEAKING_PROMPTS, WRITING_SETS } from '../src/content';
import { TASK_SPECS } from '../src/reference';

describe('bundled content', () => {
  it('loads and passes cross-file checks', () => {
    expect(contentProblems()).toEqual([]);
    expect(WRITING_SETS.length).toBeGreaterThanOrEqual(6);
    expect(EXAMINER_PROFILES.map((p) => p.id)).toEqual(['professional', 'curious', 'reserved']);
    expect(PHRASES.length).toBeGreaterThanOrEqual(40);
  });

  it('has prompts for every speaking task', () => {
    for (const task of [1, 2, 3]) expect(SPEAKING_PROMPTS.filter((p) => p.task === task).length).toBeGreaterThanOrEqual(3);
  });

  it('writing prompts state the official word range of their task', () => {
    for (const set of WRITING_SETS) {
      for (const task of set.tasks) {
        const [min, max] = TASK_SPECS.writing.tasks.find((t) => t.task === task.task)!.words;
        expect(task.prompt_fr).toContain(`${min} à ${max} mots`);
      }
    }
  });

  it('is all AI-drafted, original and still marked draft (no false review claims)', () => {
    const all = [...WRITING_SETS, ...SPEAKING_PROMPTS];
    for (const c of all) {
      expect(c.provenance.license).toBe('original');
      expect(c.provenance.status).toBe('draft');
    }
  });

  it('has reading and listening items at every practice level', () => {
    for (const level of PRACTICE_LEVELS) {
      expect(itemsFor('CE', level.id).length).toBeGreaterThan(0);
      expect(itemsFor('CO', level.id).length).toBeGreaterThan(0);
    }
    expect(CE_ITEMS.length).toBeGreaterThanOrEqual(20);
    expect(CO_ITEMS.length).toBeGreaterThanOrEqual(12);
  });

  it('every item has four distinct options and is marked draft', () => {
    for (const item of [...CE_ITEMS, ...CO_ITEMS]) {
      expect(item.provenance.status).toBe('draft');
      expect(new Set(item.options).size).toBe(4);
    }
  });
});
