import { LISTENING, listeningFor } from '../src/listening';
import { shuffledChoices, STARTER_LESSONS } from '../src/lessons';
import { checkSpoken } from '../src/spoken';

describe('Spanish Starter lessons', () => {
  it('has 8 numbered lessons with unique ids', () => {
    expect(STARTER_LESSONS.map((l) => l.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(new Set(STARTER_LESSONS.map((l) => l.id)).size).toBe(8);
  });

  it('each lesson uses its own Starter dialogue, and every Starter dialogue has a lesson', () => {
    const starter = listeningFor('es', 'starter').map((i) => i.id);
    expect(STARTER_LESSONS.map((l) => l.dialogueId).sort()).toEqual([...starter].sort());
    for (const lesson of STARTER_LESSONS) {
      const item = LISTENING.find((i) => i.id === lesson.dialogueId)!;
      expect(item.course).toBe('es');
      expect(item.level).toBe('starter');
      // Starter means short: no line over 12 words.
      for (const line of item.lines) expect(line.text.split(/\s+/).length).toBeLessThanOrEqual(12);
    }
  });

  it('has 3–4 phrases and at least 2 guided replies, each with 3 different choices and English for each', () => {
    for (const lesson of STARTER_LESSONS) {
      expect(lesson.goal.length).toBeGreaterThan(0);
      expect(lesson.phrases.length).toBeGreaterThanOrEqual(3);
      expect(lesson.phrases.length).toBeLessThanOrEqual(4);
      for (const p of lesson.phrases) expect(p.text && p.en).toBeTruthy();
      expect(lesson.replies.length).toBeGreaterThanOrEqual(2);
      for (const r of lesson.replies) {
        expect(new Set(r.choices).size).toBe(3);
        expect(r.choicesEn).toHaveLength(3);
        expect(r.answerIndex).toBeLessThan(3);
        expect(r.prompt && r.promptEn && r.tip).toBeTruthy();
      }
    }
  });

  it('the right reply passes the speaking check when said as written, and the wrong ones do not', () => {
    for (const lesson of STARTER_LESSONS) {
      for (const r of lesson.replies) {
        const right = r.choices[r.answerIndex];
        expect(checkSpoken(right, right).ok).toBe(true);
        for (const [i, wrong] of r.choices.entries()) if (i !== r.answerIndex) expect(checkSpoken(right, wrong).ok).toBe(false);
      }
    }
  });

  it('shuffles reply choices the same way every time and keeps the right answer', () => {
    const positions = STARTER_LESSONS.flatMap((l) => l.replies.map((r, i) => shuffledChoices(l.id, i, r).answerIndex));
    expect(new Set(positions).size).toBe(3);
    for (const lesson of STARTER_LESSONS) {
      lesson.replies.forEach((r, i) => {
        const s = shuffledChoices(lesson.id, i, r);
        expect([...s.order].sort()).toEqual([0, 1, 2]);
        expect(s.order[s.answerIndex]).toBe(r.answerIndex);
        expect(shuffledChoices(lesson.id, i, r)).toEqual(s);
      });
    }
  });
});
