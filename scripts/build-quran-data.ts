/**
 * Builds the app's Quran data (public/quran/*.json) from a checkout of github.com/risan/quran-json,
 * which keeps unchanged snapshots of the Tanzil Uthmani text and QuranEnc's Saheeh International
 * translation with their checksums. Every input file must match the checksum below, and verses are
 * copied verbatim: Tanzil's licence forbids changing the text, QuranEnc's forbids changing the
 * translation. Run: npm run build:quran -- /path/to/quran-json
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const REPO = 'https://github.com/risan/quran-json';
const REPO_COMMIT = '6523a9ad3b73bb7e8cb3a9cdf0ea774b8bab3123';
const INPUTS = {
  text: { path: 'data/tanzil/uthmani.json', sha256: 'adaebb377c60eba1bab6ef652959c7a0b4ccb4d0ca42145945c14ecdbeb4b761' },
  chapters: { path: 'data/tanzil/chapters.json', sha256: '5b18adae945fcb6f9fbb865dd7dc596f89a63607a4e6617ca9e37f7f10d3386b' },
  translation: { path: 'data/quranenc/english_saheeh.json', sha256: 'c12b5bed64837cb744e075fdd3b79f885aee1522d92468f36c38ff565bfdc439' },
} as const;

export const SOURCES = {
  text: {
    name: 'Tanzil Quran Text (Uthmani)',
    url: 'https://tanzil.net',
    licence: 'Tanzil Quran Text, Copyright (C) 2007-2021 Tanzil Project, CC BY 3.0. Verbatim copies only: changing the text is not allowed.',
    licenceUrl: 'https://tanzil.net/docs/text_license',
  },
  translation: {
    name: 'Saheeh International, English (QuranEnc english_saheeh v1.1.2)',
    url: 'https://quranenc.com/en/browse/english_saheeh/',
    licence: 'QuranEnc.com republication terms: no modification, credit the publisher and QuranEnc.com, keep the version number.',
    licenceUrl: 'https://quranenc.com/en/home/api',
  },
  via: { name: 'risan/quran-json (unchanged snapshots with checksums)', url: REPO, commit: REPO_COMMIT },
};

type Verse = { chapter: number; verse: number; text: string; footnotes?: string };
type Chapter = { id: number; name: string; transliteration: string; translation: string; type: string; total_verses: number };

function load<T>(root: string, input: { path: string; sha256: string }): T {
  const bytes = readFileSync(join(root, input.path));
  const sum = createHash('sha256').update(bytes).digest('hex');
  if (sum !== input.sha256) throw new Error(`${input.path}: checksum ${sum} does not match ${input.sha256}`);
  return JSON.parse(bytes.toString('utf8')) as T;
}

function main() {
  const root = process.argv[2];
  if (!root) throw new Error('Usage: npm run build:quran -- /path/to/quran-json');
  const text = load<Record<string, Verse[]>>(root, INPUTS.text);
  const translation = load<Record<string, Verse[]>>(root, INPUTS.translation);
  const { chapters } = load<{ chapters: Chapter[] }>(root, INPUTS.chapters);
  if (chapters.length !== 114) throw new Error('Expected 114 chapters');

  const out = join(process.cwd(), 'public', 'quran');
  mkdirSync(out, { recursive: true });
  let total = 0;
  const files: Record<string, string> = {};
  const write = (name: string, data: unknown) => {
    const body = `${JSON.stringify(data)}\n`;
    writeFileSync(join(out, name), body);
    files[name] = createHash('sha256').update(body).digest('hex');
  };
  for (const ch of chapters) {
    const ar = text[String(ch.id)] ?? [];
    const en = translation[String(ch.id)] ?? [];
    if (ar.length !== ch.total_verses || en.length !== ch.total_verses) throw new Error(`Surah ${ch.id}: verse counts differ`);
    const verses = ar.map((v, i) => {
      const t = en[i]!;
      if (v.chapter !== ch.id || t.chapter !== ch.id || v.verse !== i + 1 || t.verse !== i + 1) throw new Error(`Surah ${ch.id}: verses do not line up at ${i + 1}`);
      return { n: v.verse, ar: v.text, en: t.text, ...(t.footnotes ? { notes: t.footnotes } : null) };
    });
    total += verses.length;
    write(`${ch.id}.json`, { number: ch.id, verses });
  }
  if (total !== 6236) throw new Error(`Expected 6236 verses, got ${total}`);
  const index = {
    sources: SOURCES,
    chapters: chapters.map((c) => ({ number: c.id, name: c.name, englishName: c.transliteration, englishNameTranslation: c.translation, numberOfAyahs: c.total_verses })),
  };
  write('index.json', index);
  // Checksums of what was written: a test recomputes them, so any later edit to a file fails.
  writeFileSync(join(out, 'manifest.json'), `${JSON.stringify({ inputs: INPUTS, files }, null, 1)}\n`);
  console.log(`Wrote 114 surahs (${total} verses), index.json and manifest.json to public/quran`);
}

main();
