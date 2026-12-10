// Shape-only fixtures: placeholder strings, NOT Quran text. They test parsing, not content.
import { combineEditions, JUZ_AMMA, parseWordByWord } from '@/lib/quran';

const meta = { number: 112, name: 'NAME', englishName: 'Name', englishNameTranslation: 'Meaning', numberOfAyahs: 2 };
const edition = (identifier: string, extra: (i: number) => object = () => ({})) => ({
  ...meta,
  edition: { identifier },
  ayahs: [1, 2].map((i) => ({ numberInSurah: i, text: `${identifier}-${i}`, ...extra(i) })),
});
const ok = {
  code: 200,
  data: [edition('quran-uthmani'), edition('en.sahih'), edition('ar.alafasy', (i) => ({ audio: `https://cdn.example/${i}.mp3` }))],
};

describe('combineEditions', () => {
  it('joins text, translation and audio verse by verse, unchanged', () => {
    const s = combineEditions(ok);
    expect(s.meta.englishName).toBe('Name');
    expect(s.ayahs).toEqual([
      { number: 1, arabic: 'quran-uthmani-1', english: 'en.sahih-1', audio: 'https://cdn.example/1.mp3' },
      { number: 2, arabic: 'quran-uthmani-2', english: 'en.sahih-2', audio: 'https://cdn.example/2.mp3' },
    ]);
  });
  it('rejects responses that are not what we expect', () => {
    expect(() => combineEditions({ code: 404, data: [] })).toThrow();
    expect(() => combineEditions({ ...ok, data: [ok.data[0], ok.data[1]] })).toThrow();
    const short = { ...ok, data: [ok.data[0], { ...ok.data[1], ayahs: ok.data[1]!.ayahs.slice(0, 1) }, ok.data[2]] };
    expect(() => combineEditions(short)).toThrow('same verses');
    const missing = { ...ok, data: [ok.data[0], { ...ok.data[1], edition: { identifier: 'other' } }, ok.data[2]] };
    expect(() => combineEditions(missing)).toThrow('Missing edition');
  });
});

describe('parseWordByWord', () => {
  it('keeps words with their meanings and drops verse-end markers', () => {
    const m = parseWordByWord({
      verses: [{ verse_number: 1, words: [
        { char_type_name: 'word', text_uthmani: 'W1', translation: { text: 'm1' } },
        { char_type_name: 'word', text_uthmani: 'W2', translation: { text: null } },
        { char_type_name: 'end', text_uthmani: '١', translation: { text: '(1)' } },
      ] }],
    });
    expect(m.get(1)).toEqual([{ arabic: 'W1', meaning: 'm1' }, { arabic: 'W2', meaning: '' }]);
  });
});

it("Juz' Amma is surahs 78 to 114", () => {
  expect(JUZ_AMMA[0]).toBe(78);
  expect(JUZ_AMMA[JUZ_AMMA.length - 1]).toBe(114);
  expect(JUZ_AMMA).toHaveLength(37);
});
