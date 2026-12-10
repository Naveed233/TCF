import { useAudioPlayer } from 'expo-audio';
import { useEffect, useState } from 'react';

import { backendConfigured, callFunction, type ApiResult } from '@/lib/backend';

const urls = new Map<string, string>();

/** Public URL of the natural-voice recording for a listening item (generated once on the server). */
export async function listeningAudioUrl(itemId: string): Promise<ApiResult<string>> {
  const hit = urls.get(itemId);
  if (hit) return { ok: true, data: hit };
  const result = await callFunction<{ url: string }>('listening-audio', { itemId });
  if (!result.ok) return result;
  urls.set(itemId, result.data.url);
  return { ok: true, data: result.data.url };
}

export type ListeningAudioState = 'off' | 'loading' | 'ready' | 'failed';

/**
 * Loads the item's recording as soon as the question opens, so a tap can start playback
 * synchronously: mobile browsers block audio that starts after an async wait.
 * 'off' (no server in this build) and 'failed' mean: use the device voice instead.
 */
export function useListeningAudio(itemId: string | null) {
  const enabled = Boolean(itemId) && backendConfigured;
  // The answer for the last item asked about; state for the current item is derived from it.
  const [result, setResult] = useState<{ itemId: string; url: string | null; error: string | null } | null>(null);
  const current = enabled && result?.itemId === itemId ? result : null;
  const state: ListeningAudioState = !enabled ? 'off' : !current ? 'loading' : current.url ? 'ready' : 'failed';
  const error = current?.error ?? null;
  const player = useAudioPlayer(current?.url ?? null);

  useEffect(() => {
    if (!itemId || !backendConfigured) return;
    let alive = true;
    listeningAudioUrl(itemId).then((r) => {
      if (!alive) return;
      if (!r.ok) console.warn('Listening audio unavailable', r.error.code, r.error.message);
      setResult(r.ok ? { itemId, url: r.data, error: null } : { itemId, url: null, error: r.error.message });
    });
    return () => {
      alive = false;
    };
  }, [itemId]);

  return {
    state,
    error,
    /** Plays from the start; rate < 1 slows it down with pitch kept natural. */
    play(rate = 1) {
      player.setPlaybackRate(rate, 'high');
      void player.seekTo(0);
      player.play();
    },
    stop() {
      if (state === 'ready') player.pause();
    },
  };
}
