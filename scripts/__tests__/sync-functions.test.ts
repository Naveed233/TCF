import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { SYNC_DIR, SYNCED_FILES } from '../sync-functions';

describe('Edge Function synced files', () => {
  it.each(SYNCED_FILES)('%s is identical to its copy (run npm run sync:functions)', (from, to) => {
    const root = join(__dirname, '..', '..');
    expect(readFileSync(join(root, SYNC_DIR, to), 'utf8')).toBe(readFileSync(join(root, from), 'utf8'));
  });
});
