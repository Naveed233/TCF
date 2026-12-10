import { COURSES } from '../src/courses';
import { shuffledOptions } from '../src/listening';
import { parseRuby, plainText, READING, readingFor } from '../src/reading';

describe('furigana markup', () => {
  it('splits bases and readings', () => {
    expect(parseRuby('{会社|かいしゃ}に{行|い}く')).toEqual([{ base: '会社', ruby: 'かいしゃ' }, { base: 'に' }, { base: '行', ruby: 'い' }, { base: 'く' }]);
    expect(plainText('{会社|かいしゃ}に{行|い}く')).toBe('会社に行く');
  });
  it('rejects broken markup', () => {
    expect(() => parseRuby('{会社|かいしゃ')).toThrow();
    expect(() => parseRuby('会社|かいしゃ}')).toThrow();
  });
});

describe('reading passages', () => {
  it('parse cleanly, readings are kana only, and every level has a passage', () => {
    for (const p of READING) {
      for (const t of parseRuby(p.text)) if (t.ruby) expect(t.ruby).toMatch(/^[぀-ゟ゠-ヿー]+$/);
      expect(p.questions.length).toBeGreaterThan(0);
    }
    for (const level of COURSES.ja.levels) expect(readingFor(level.id).length).toBeGreaterThan(0);
  });
  it('question ids are unique and shuffled answers stay correct', () => {
    const ids = READING.flatMap((p) => p.questions.map((q) => q.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of READING.flatMap((p) => p.questions)) {
      const s = shuffledOptions(q);
      expect(s.options[s.answerIndex]).toBe(q.options[q.answerIndex]);
    }
  });
});
