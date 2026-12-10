import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { hadithUrl, parseHadithSet, QURANIC_DUAS } from '@/lib/islamic';

const PUBLIC = join(__dirname, '../../../public');
const readJson = (path: string) => JSON.parse(readFileSync(join(PUBLIC, path), 'utf8'));

describe('Quranic duas', () => {
  it('point at real verses whose translation contains the expected words', () => {
    const titles = new Set<string>();
    for (const d of QURANIC_DUAS) {
      const surah = readJson(`quran/${d.surah}.json`) as { verses: { n: number; en: string }[] };
      const to = d.to ?? d.from;
      expect(to).toBeGreaterThanOrEqual(d.from);
      const verses = surah.verses.filter((v) => v.n >= d.from && v.n <= to);
      expect(verses).toHaveLength(to - d.from + 1);
      const text = verses.map((v) => v.en).join(' ');
      if (!text.includes(d.check)) throw new Error(`${d.surah}:${d.from} does not contain "${d.check}"`);
      expect(titles.has(d.title)).toBe(false);
      titles.add(d.title);
    }
    expect(QURANIC_DUAS.length).toBeGreaterThanOrEqual(30);
  });
});

describe('HadeethEnc data (public/data)', () => {
  it.each([
    ['hadith', 50],
    ['duas-hadith', 30],
  ])('%s: at least %i complete, sourced records with an explanation', (name, min) => {
    const raw = readJson(`data/${name}.json`);
    const set = parseHadithSet(raw);
    expect(set.order.length).toBeGreaterThanOrEqual(min);
    expect(new Set(set.order).size).toBe(set.order.length);
    for (const id of set.order) {
      const h = set.items[id]!;
      expect(h.id).toBe(id);
      expect(h.explanation.trim().length).toBeGreaterThan(20);
      expect(h.grade.trim()).not.toBe('');
      expect(h.attribution.trim()).not.toBe('');
      // Only authentic or sound (hasan) hadith, as graded by the source.
      expect(h.grade).toMatch(/authentic|sahih|hasan|good/i);
      expect(hadithUrl(set, id)).toBe(`https://hadeethenc.com/en/browse/hadith/${id}`);
    }
    expect(set.source.terms).toMatch(/^https:\/\//);
  });

  it('rejects a file whose lists name a hadith it does not contain', () => {
    const raw = readJson('data/hadith.json');
    expect(() => parseHadithSet({ ...raw, order: [...raw.order, 'missing'] })).toThrow('Missing hadith missing');
  });
});
