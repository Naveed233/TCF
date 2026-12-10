/**
 * V2 duas and hadith. Quranic duas are verse references only: their text and translation come
 * from the bundled Quran (see quran.ts). Prophetic duas and hadith come from HadeethEnc.com,
 * stored unchanged in public/data by scripts/fetch-hadeethenc.ts. Nothing here writes or edits
 * religious text; the titles of the Quranic duas are this app's own short labels.
 */
import { Platform } from 'react-native';
import { z } from 'zod';

const BASE = Platform.OS === 'web' ? '' : 'https://maqbool-language.vercel.app';

/**
 * A supplication in the Quran: surah, first and last verse. `check` is a phrase the Saheeh
 * International text of these verses must contain, so a wrong reference fails the tests.
 */
export type QuranicDua = { title: string; surah: number; from: number; to?: number; check: string };

export const QURANIC_DUAS: readonly QuranicDua[] = [
  { title: 'Guidance to the straight path', surah: 1, from: 6, to: 7, check: 'Guide us' },
  { title: 'Accept our deeds', surah: 2, from: 127, check: 'Our Lord' },
  { title: 'Make us submit to You', surah: 2, from: 128, check: 'Our Lord' },
  { title: 'Good in this world and the Hereafter', surah: 2, from: 201, check: 'Our Lord' },
  { title: 'Patience and firm feet', surah: 2, from: 250, check: 'Our Lord' },
  { title: 'Do not burden us beyond our strength', surah: 2, from: 286, check: 'Our Lord' },
  { title: 'Keep our hearts steady', surah: 3, from: 8, check: 'Our Lord' },
  { title: 'Forgive us and protect us from the Fire', surah: 3, from: 16, check: 'Our Lord' },
  { title: 'For righteous children (Zakariyya)', surah: 3, from: 38, check: 'My Lord' },
  { title: 'Forgive our excesses', surah: 3, from: 147, check: 'Our Lord' },
  { title: 'Forgive us and let us die with the righteous', surah: 3, from: 193, to: 194, check: 'Our Lord' },
  { title: 'We have wronged ourselves (Adam and Hawwa)', surah: 7, from: 23, check: 'Our Lord' },
  { title: 'Pour patience upon us', surah: 7, from: 126, check: 'Our Lord' },
  { title: 'Let me and my children keep the prayer (Ibrahim)', surah: 14, from: 40, check: 'My Lord' },
  { title: 'Forgive me, my parents and the believers', surah: 14, from: 41, check: 'Our Lord' },
  { title: 'Mercy for my parents', surah: 17, from: 24, check: 'My Lord' },
  { title: 'A good entrance and a good exit', surah: 17, from: 80, check: 'My Lord' },
  { title: 'Mercy and right guidance (the youths of the cave)', surah: 18, from: 10, check: 'Our Lord' },
  { title: 'Open my heart and ease my task (Musa)', surah: 20, from: 25, to: 28, check: 'My Lord' },
  { title: 'Increase me in knowledge', surah: 20, from: 114, check: 'My Lord' },
  { title: 'In hardship (Ayyub)', surah: 21, from: 83, check: 'adversity has touched me' },
  { title: 'In distress (Yunus)', surah: 21, from: 87, check: 'no deity except You' },
  { title: 'Do not leave me alone (Zakariyya)', surah: 21, from: 89, check: 'My Lord' },
  { title: 'Refuge from the devils', surah: 23, from: 97, to: 98, check: 'My Lord' },
  { title: 'We believe, so forgive us', surah: 23, from: 109, check: 'Our Lord' },
  { title: 'Forgive and have mercy', surah: 23, from: 118, check: 'My Lord' },
  { title: 'Keep the punishment of Hell away from us', surah: 25, from: 65, to: 66, check: 'Our Lord' },
  { title: 'Comfort in our spouses and children', surah: 25, from: 74, check: 'Our Lord' },
  { title: 'Wisdom and the company of the righteous (Ibrahim)', surah: 26, from: 83, to: 85, check: 'My Lord' },
  { title: 'Make me grateful (Sulayman)', surah: 27, from: 19, check: 'My Lord' },
  { title: 'In need of any good (Musa)', surah: 28, from: 24, check: 'My Lord' },
  { title: 'Gratitude and righteous offspring', surah: 46, from: 15, check: 'My Lord' },
  { title: 'For the believers who came before us', surah: 59, from: 10, check: 'Our Lord' },
  { title: 'Upon You we rely', surah: 60, from: 4, to: 5, check: 'Our Lord' },
  { title: 'Perfect our light', surah: 66, from: 8, check: 'Our Lord' },
  { title: 'Forgive me, my parents and the believers (Nuh)', surah: 71, from: 28, check: 'My Lord' },
];

const HadithSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  hadeeth: z.string().min(1),
  attribution: z.string(),
  grade: z.string(),
  explanation: z.string(),
  hints: z.array(z.string()).optional(),
  hadeeth_ar: z.string().optional(),
});
export type Hadith = z.infer<typeof HadithSchema>;

const HadithFile = z.object({
  source: z.object({ name: z.string(), site: z.string(), browse: z.string(), terms: z.string(), fetchedAt: z.string() }),
  categories: z.array(z.object({ id: z.string(), title: z.string(), hadeethIds: z.array(z.string()) })),
  order: z.array(z.string()),
  items: z.record(z.string(), HadithSchema),
});
export type HadithSet = z.infer<typeof HadithFile>;
export type HadithSetName = 'hadith' | 'duas-hadith';

/** Checks a stored file: every listed hadith is present. Display fields only; the file stays as stored. */
export function parseHadithSet(raw: unknown): HadithSet {
  const set = HadithFile.parse(raw);
  for (const id of set.order) if (!set.items[id]) throw new Error(`Missing hadith ${id}`);
  for (const c of set.categories) for (const id of c.hadeethIds) if (!set.items[id]) throw new Error(`Missing hadith ${id}`);
  return set;
}

/** Link to the hadith's page on HadeethEnc.com. */
export function hadithUrl(set: Pick<HadithSet, 'source'>, id: string): string {
  return set.source.browse.replace('{id}', id);
}

/** Progress key for a hadith the learner has opened, per set ("hadith:123", "duas-hadith:456"). */
export const hadithResultId = (set: HadithSetName, id: string) => `${set}:${id}`;

const cache = new Map<string, Promise<HadithSet>>();
export function loadHadithSet(name: HadithSetName): Promise<HadithSet> {
  let hit = cache.get(name);
  if (!hit) {
    hit = fetch(`${BASE}/data/${name}.json`).then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return parseHadithSet(await res.json());
    });
    cache.set(name, hit);
    hit.catch(() => cache.delete(name));
  }
  return hit;
}
