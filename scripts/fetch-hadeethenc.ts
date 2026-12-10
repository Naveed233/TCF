/**
 * Downloads hadith (with explanation and lessons) from HadeethEnc.com's official API into
 * public/data/hadith.json and public/data/duas-hadith.json. Records are stored exactly as the API
 * returns them: the republishing terms (IslamHouse/HadeethEnc policy) forbid changing the text,
 * and require the source and its metadata to be kept. Run: npm run fetch:hadeethenc
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const API = 'https://hadeethenc.com/api/v1';
const TERMS = 'https://github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub#-republishing-conditions';

/** HadeethEnc categories, chosen for a family learning meaning (not jurisprudence detail). */
const SETS = {
  hadith: [272, 273, 274, 277, 278, 279], // merits: Quran, parents, kinship, good deeds, remembrance, supplication
  'duas-hadith': [301, 302, 303, 305, 306, 307, 293, 313], // morning/evening, timeless, home, bathroom, mosque, hard times, sleep, reported duas
} as const;

type Category = { id: string; title: string; hadeeths_count?: string | number; parent_id?: string | null };
type ListPage = { data: { id: string; title: string; translations: string[] }[]; meta: { last_page: number } };

async function get<T>(path: string): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${API}${path}`);
    if (res.ok) return (await res.json()) as T;
    if (attempt >= 3) throw new Error(`${res.status} for ${path}`);
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
}

async function main() {
  const categories = await get<Category[]>('/categories/list/?language=en');
  const outDir = join(process.cwd(), 'public', 'data');
  mkdirSync(outDir, { recursive: true });
  for (const [name, ids] of Object.entries(SETS)) {
    const order: string[] = [];
    const seen = new Set<string>();
    const cats = [];
    for (const categoryId of ids) {
      const cat = categories.find((c) => c.id === String(categoryId));
      if (!cat) throw new Error(`Unknown category ${categoryId}`);
      const memberIds: string[] = [];
      for (let page = 1; ; page++) {
        const list = await get<ListPage>(`/hadeeths/list/?language=en&category_id=${categoryId}&page=${page}&per_page=100`);
        for (const h of list.data) if (h.translations.includes('en')) memberIds.push(h.id);
        if (page >= Number(list.meta.last_page)) break;
      }
      cats.push({ id: cat.id, title: cat.title, hadeethIds: memberIds });
      for (const id of memberIds) if (!seen.has(id)) (seen.add(id), order.push(id));
    }
    const items: Record<string, unknown> = {};
    for (const id of order) {
      items[id] = await get<Record<string, unknown>>(`/hadeeths/one/?language=en&id=${id}`);
      await new Promise((r) => setTimeout(r, 150));
    }
    const file = {
      source: {
        name: 'HadeethEnc.com: Encyclopedia of Translated Prophetic Hadiths',
        site: 'https://hadeethenc.com',
        api: `${API}/hadeeths/one/?language=en&id={id}`,
        browse: 'https://hadeethenc.com/en/browse/hadith/{id}',
        terms: TERMS,
        note: 'Stored unchanged, as returned by the official API.',
        fetchedAt: new Date().toISOString(),
      },
      categories: cats,
      order,
      items,
    };
    writeFileSync(join(outDir, `${name}.json`), `${JSON.stringify(file)}\n`);
    console.log(`${name}: ${order.length} hadith in ${cats.length} categories`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
