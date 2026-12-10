import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { audioUrl, JUZ_AMMA, parseSurah, parseWordByWord, type SurahMeta } from '@/lib/quran';

const DIR = join(__dirname, '../../../public/quran');
const readJson = (name: string) => JSON.parse(readFileSync(join(DIR, name), 'utf8'));

// Shape-only fixtures for the parser: placeholder strings, NOT Quran text.
const chapters: SurahMeta[] = [
  { number: 1, name: 'N1', englishName: 'One', englishNameTranslation: 'm', numberOfAyahs: 7 },
  { number: 2, name: 'N2', englishName: 'Two', englishNameTranslation: 'm', numberOfAyahs: 2 },
];

describe('parseSurah', () => {
  it('joins a surah file with its details and recitation, unchanged', () => {
    const s = parseSurah({ number: 2, verses: [{ n: 1, ar: 'A1', en: 'E1', notes: 'F1' }, { n: 2, ar: 'A2', en: 'E2' }] }, chapters, 2);
    expect(s.meta.englishName).toBe('Two');
    expect(s.ayahs).toEqual([
      { number: 1, arabic: 'A1', english: 'E1', notes: 'F1', audio: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/8.mp3' },
      { number: 2, arabic: 'A2', english: 'E2', notes: null, audio: 'https://cdn.islamic.network/quran/audio/128/ar.alafasy/9.mp3' },
    ]);
  });

  it('rejects a file that is not the surah asked for, or is incomplete', () => {
    const two = { number: 2, verses: [{ n: 1, ar: 'A', en: 'E' }, { n: 2, ar: 'A', en: 'E' }] };
    expect(() => parseSurah(two, chapters, 1)).toThrow('Not surah 1');
    expect(() => parseSurah({ ...two, verses: two.verses.slice(0, 1) }, chapters, 2)).toThrow('Verse count');
    expect(() => parseSurah({ ...two, verses: [two.verses[1], two.verses[0]].map((v, i) => ({ ...v, n: 2 - i })) }, chapters, 2)).toThrow('line up');
    expect(() => parseSurah({ number: 2, verses: [{ n: 1, ar: '', en: 'E' }] }, chapters, 2)).toThrow();
  });
});

describe('audioUrl', () => {
  it('numbers verses across the whole Quran', () => {
    const all: SurahMeta[] = readJson('index.json').chapters;
    expect(audioUrl(all, 1, 1)).toMatch(/\/1\.mp3$/);
    expect(audioUrl(all, 2, 255)).toMatch(/\/262\.mp3$/); // Ayat al-Kursi
    expect(audioUrl(all, 114, 6)).toMatch(/\/6236\.mp3$/);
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

describe('bundled Quran data (public/quran)', () => {
  it('is exactly what the build wrote: every file matches its recorded checksum', () => {
    const { files } = readJson('manifest.json') as { files: Record<string, string> };
    expect(Object.keys(files)).toHaveLength(115);
    for (const [name, sum] of Object.entries(files)) {
      expect(createHash('sha256').update(readFileSync(join(DIR, name))).digest('hex')).toBe(sum);
    }
  });

  it('has all 114 surahs and 6236 verses, each parsing with its details', () => {
    const all: SurahMeta[] = readJson('index.json').chapters;
    let total = 0;
    for (const c of all) total += parseSurah(readJson(`${c.number}.json`), all, c.number).ayahs.length;
    expect(total).toBe(6236);
  });

  it('names its sources and their terms', () => {
    const { sources } = readJson('index.json');
    expect(sources.text.licenceUrl).toBe('https://tanzil.net/docs/text_license');
    expect(sources.translation.name).toMatch(/v1\.1\.2/);
  });
});
