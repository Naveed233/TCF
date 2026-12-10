/**
 * V2 Quran reader data. The text (Tanzil Uthmani) and the translation (Saheeh International,
 * QuranEnc v1.1.2) ship with the app in public/quran, built by scripts/build-quran-data.ts from
 * checksummed, unchanged snapshots. Recitation (Mishary Alafasy) streams from cdn.islamic.network
 * and word-by-word meanings come from Quran.com's public API. Nothing here generates or edits Quran
 * text: it is shown exactly as stored, and a file that does not match the expected shape is rejected.
 */
import { Platform } from 'react-native';
import { z } from 'zod';

export const QURAN_SOURCES = {
  text: 'Quran text: Tanzil Project (tanzil.net), Uthmani script, unmodified (CC BY 3.0)',
  translation: 'English translation: Saheeh International, published by QuranEnc.com (english_saheeh v1.1.2), unmodified',
  recitation: 'Recitation: Mishary Rashid Alafasy (cdn.islamic.network)',
  via: 'Text and translation from unchanged snapshots in github.com/risan/quran-json; word-by-word meanings from Quran.com',
} as const;

/** The same site in the browser; the deployed site from a native build. */
const BASE = Platform.OS === 'web' ? '' : 'https://maqbool-language.vercel.app';
const AUDIO = 'https://cdn.islamic.network/quran/audio/128/ar.alafasy';

/** Juz' Amma: surahs 78 to 114. */
export const JUZ_AMMA = Array.from({ length: 37 }, (_, i) => 78 + i);
export const LONGER_SURAHS = Array.from({ length: 77 }, (_, i) => 1 + i);

const SurahMetaSchema = z.object({
  number: z.number().int().min(1).max(114),
  name: z.string().min(1),
  englishName: z.string().min(1),
  englishNameTranslation: z.string(),
  numberOfAyahs: z.number().int().min(1),
});
export type SurahMeta = z.infer<typeof SurahMetaSchema>;

const IndexFile = z.object({ chapters: z.array(SurahMetaSchema).length(114) });
const SurahFile = z.object({
  number: z.number().int().min(1).max(114),
  verses: z.array(z.object({ n: z.number().int().min(1), ar: z.string().min(1), en: z.string().min(1), notes: z.string().optional() })).min(1),
});

export type Ayah = { number: number; arabic: string; english: string; notes: string | null; audio: string };
export type Surah = { meta: SurahMeta; ayahs: Ayah[] };

/** Recitation file for a verse: the CDN numbers verses 1 to 6236 across the whole Quran. */
export function audioUrl(chapters: readonly SurahMeta[], surah: number, verse: number): string {
  let before = 0;
  for (const c of chapters) if (c.number < surah) before += c.numberOfAyahs;
  return `${AUDIO}/${before + verse}.mp3`;
}

/** Joins a surah file with its chapter details. Throws if the file is not the expected surah. */
export function parseSurah(raw: unknown, chapters: readonly SurahMeta[], n: number): Surah {
  const file = SurahFile.parse(raw);
  const meta = chapters.find((c) => c.number === n);
  if (!meta || file.number !== n) throw new Error(`Not surah ${n}`);
  if (file.verses.length !== meta.numberOfAyahs) throw new Error('Verse count does not match');
  return {
    meta,
    ayahs: file.verses.map((v, i) => {
      if (v.n !== i + 1) throw new Error('Verse numbers do not line up');
      return { number: v.n, arabic: v.ar, english: v.en, notes: v.notes ?? null, audio: audioUrl(chapters, n, v.n) };
    }),
  };
}

const WbwResponse = z.object({
  verses: z.array(
    z.object({
      verse_number: z.number().int().min(1),
      words: z.array(z.object({ char_type_name: z.string(), text_uthmani: z.string().optional(), translation: z.object({ text: z.string().nullable() }).optional() })),
    }),
  ),
});
export type Word = { arabic: string; meaning: string };

/** Word-by-word meanings per verse number (end-of-verse markers dropped). */
export function parseWordByWord(raw: unknown): Map<number, Word[]> {
  const parsed = WbwResponse.parse(raw);
  const out = new Map<number, Word[]>();
  for (const v of parsed.verses) {
    out.set(
      v.verse_number,
      v.words.filter((w) => w.char_type_name === 'word' && w.text_uthmani).map((w) => ({ arabic: w.text_uthmani!, meaning: w.translation?.text ?? '' })),
    );
  }
  return out;
}

async function getJson(url: string, timeoutMs = 15000): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const cache = new Map<string, Promise<unknown>>();
function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  let hit = cache.get(key) as Promise<T> | undefined;
  if (!hit) {
    hit = load();
    cache.set(key, hit);
    hit.catch(() => cache.delete(key)); // let a failed load be retried
  }
  return hit;
}

export function loadSurahList(): Promise<SurahMeta[]> {
  return cached('list', async () => IndexFile.parse(await getJson(`${BASE}/quran/index.json`)).chapters);
}

export function loadSurah(n: number): Promise<Surah> {
  return cached(`surah:${n}`, async () => {
    const [chapters, raw] = await Promise.all([loadSurahList(), getJson(`${BASE}/quran/${n}.json`)]);
    return parseSurah(raw, chapters, n);
  });
}

export function loadWordByWord(n: number): Promise<Map<number, Word[]>> {
  return cached(`wbw:${n}`, async () =>
    parseWordByWord(await getJson(`https://api.quran.com/api/v4/verses/by_chapter/${n}?words=true&word_fields=text_uthmani&per_page=300`)),
  );
}
