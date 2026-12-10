/**
 * Copies the shared contract and bundled content the Edge Functions need into
 * supabase/functions/_shared/synced/, so each function deploys self-contained.
 * A Jest test fails if the copies drift. Run: npm run sync:functions
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export const SYNCED_FILES: [from: string, to: string][] = [
  ['packages/core/src/feedback.ts', 'feedback.ts'],
  ['packages/core/src/text.ts', 'text.ts'],
  ['packages/core/src/courses.ts', 'courses.ts'],
  ['packages/core/src/scenarios.ts', 'scenarios.ts'],
  ['packages/core/src/listening.ts', 'listening.ts'],
  ['content/reference/rubric.json', 'rubric.json'],
  ['content/reference/task-specs.json', 'task-specs.json'],
  ['content/writing/sets.json', 'writing-sets.json'],
  ['content/speaking/prompts.json', 'speaking-prompts.json'],
  ['content/speaking/examiners.json', 'examiners.json'],
  ['content/items/co.json', 'co-items.json'],
];

export const SYNC_DIR = 'supabase/functions/_shared/synced';

if (require.main === module) {
  const root = join(__dirname, '..');
  mkdirSync(join(root, SYNC_DIR), { recursive: true });
  for (const [from, to] of SYNCED_FILES) {
    copyFileSync(join(root, from), join(root, SYNC_DIR, to));
    console.log(`synced ${from} -> ${SYNC_DIR}/${to}`);
  }
}
