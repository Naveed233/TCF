import { contentProblems, EXAMINER_PROFILES, PHRASES, SPEAKING_PROMPTS, WRITING_SETS } from '../src/content';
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
});
