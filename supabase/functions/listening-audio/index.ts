/**
 * POST { itemId } → { url }
 * Returns a public URL to natural-voice audio for a bundled listening item. The first request
 * per item generates it with OpenAI text-to-speech and caches it in Storage; later requests,
 * from anyone, reuse the file. Only bundled items can be spoken: no arbitrary text.
 */
import { z } from 'zod';

import { CO_ITEMS } from '../_shared/content.ts';
import { LISTENING } from '../_shared/synced/listening.ts';
import { handler, HttpError, json, readBody } from '../_shared/http.ts';
import { requireUser, serviceClient, takeQuota } from '../_shared/supabase.ts';
import { audioPath, DEFAULT_TTS_MODEL, synthesize, type SpeakableItem } from '../_shared/tts.ts';

export const BUCKET = 'listening-audio';
const Body = z.object({ itemId: z.string().min(1).max(64) });

/** V1 French items and V2 Japanese/Spanish items; nothing else can be spoken. */
function findItem(itemId: string): SpeakableItem | null {
  const fr = CO_ITEMS.find((i) => i.id === itemId);
  if (fr) return { id: fr.id, lines: fr.lines, language: 'fr' };
  const v2 = LISTENING.find((i) => i.id === itemId);
  if (v2) return { id: v2.id, lines: v2.lines, language: v2.course };
  return null;
}

Deno.serve(
  handler(async (req) => {
    const user = await requireUser(req);
    const { itemId } = await readBody(req, Body);
    const item = findItem(itemId);
    if (!item) throw new HttpError(404, 'not-found', `Unknown listening item ${itemId}`);

    const model = Deno.env.get('OPENAI_TTS_MODEL') || DEFAULT_TTS_MODEL;
    const path = await audioPath(item, model);
    const storage = serviceClient().storage.from(BUCKET);
    const url = storage.getPublicUrl(path).data.publicUrl;

    const cached = await fetch(url, { method: 'HEAD' });
    if (cached.ok) return json({ url, cached: true });

    // Only a cache miss costs money, so only a miss counts against the quotas.
    await takeQuota(user.id, 'listening-audio');
    const wav = await synthesize(item, model);
    const { error } = await storage.upload(path, wav, { contentType: 'audio/wav', cacheControl: '31536000', upsert: true });
    if (error) {
      console.error('Audio upload failed', error);
      throw new HttpError(500, 'storage', 'Could not save the audio. Please try again.');
    }
    return json({ url, cached: false });
  }),
);
