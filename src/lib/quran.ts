/**
 * V2 Quran reader data. Text, translation and recitation are fetched at runtime from
 * Al Quran Cloud (alquran.cloud), which serves the Tanzil Uthmani text, the Saheeh
 * International translation and Mishary Alafasy's recitation. Word-by-word meanings come
 * from Quran.com's public API. Nothing here generates or edits Quran text: it is shown
 * exactly as received, and a response that does not match the expected shape is rejected.
 */
import { z } from 'zod';

export const QURAN_SOURCES = {
  text: 'Quran text: Tanzil Project (tanzil.net), Uthmani script, unmodified',
  translation: 'English translation: Saheeh International',
  recitation: 'Recitation: Mishary Rashid Alafasy',
  via: 'Delivered by Al Quran Cloud (alquran.cloud); word-by-word meanings from Quran.com',
} as const;

const API = 'https://api.alquran.cloud/v1';
const EDITIONS = ['quran-uthmani', 'en.sahih', 'ar.alafasy'] as const;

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

const SurahListResponse = z.object({ code: z.literal(200), data: z.array(SurahMetaSchema).length(114) });

const EditionAyah = z.object({ numberInSurah: z.number().int().min(1), text: z.string(), audio: z.string().url().optional() });
const EditionSurah = SurahMetaSchema.extend({ edition: z.object({ identifier: z.string() }), ayahs: z.array(EditionAyah).min(1) });
const SurahResponse = z.object({ code: z.literal(200), data: z.array(EditionSurah).length(EDITIONS.length) });

export type Ayah = { number: number; arabic: string; english: string; audio: string | null };
export type Surah = { meta: SurahMeta; ayahs: Ayah[] };

/** Joins the three editions verse by verse. Throws if they disagree on the verses. */
export function combineEditions(raw: unknown): Surah {
  const parsed = SurahResponse.parse(raw);
  const by = (id: string) => {
    const e = parsed.data.find((d) => d.edition.identifier === id);
    if (!e) throw new Error(`Missing edition ${id}`);
    return e;
  };
  const arabic = by('quran-uthmani');
  const english = by('en.sahih');
  const audio = by('ar.alafasy');
  const count = arabic.ayahs.length;
  if (count !== arabic.numberOfAyahs || english.ayahs.length !== count || audio.ayahs.length !== count) {
    throw new Error('Editions do not have the same verses');
  }
  const { edition: _e, ayahs: _a, ...meta } = arabic;
  return {
    meta,
    ayahs: arabic.ayahs.map((a, i) => {
      if (english.ayahs[i]!.numberInSurah !== a.numberInSurah) throw new Error('Verse numbers do not line up');
      return { number: a.numberInSurah, arabic: a.text, english: english.ayahs[i]!.text, audio: audio.ayahs[i]!.audio ?? null };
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
  return cached('list', async () => SurahListResponse.parse(await getJson(`${API}/surah`)).data);
}

export function loadSurah(n: number): Promise<Surah> {
  return cached(`surah:${n}`, async () => combineEditions(await getJson(`${API}/surah/${n}/editions/${EDITIONS.join(',')}`)));
}

export function loadWordByWord(n: number): Promise<Map<number, Word[]>> {
  return cached(`wbw:${n}`, async () =>
    parseWordByWord(await getJson(`https://api.quran.com/api/v4/verses/by_chapter/${n}?words=true&word_fields=text_uthmani&per_page=300`)),
  );
}
