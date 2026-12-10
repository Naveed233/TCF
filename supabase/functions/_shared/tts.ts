import OpenAI from 'openai';

import type { ScriptLine } from './content.ts';
import { HttpError } from './http.ts';
import { openaiError } from './openai.ts';

/**
 * Natural listening audio: each speaker turn is spoken by an OpenAI neural voice, the raw PCM
 * of all turns is joined with short pauses and wrapped as one WAV file. Generated once per item
 * and cached in Storage, so cached files keep working even after a model is retired.
 */
export const DEFAULT_TTS_MODEL = 'gpt-4o-mini-tts';
export const TTS_VOICES: Record<ScriptLine['voice'], string> = { female: 'marin', male: 'cedar' };
export type SpokenLanguage = 'fr' | 'ja' | 'es';
/** Something to speak: an id for caching, the turns, and their language. */
export type SpeakableItem = { id: string; lines: readonly ScriptLine[]; language: SpokenLanguage };

export const TTS_INSTRUCTIONS: Record<SpokenLanguage, string> = {
  fr: "Locuteur natif francophone. Français standard, accent neutre, débit naturel d'une vraie conversation ou annonce, intonation vivante. Comme un enregistrement d'examen de compréhension orale.",
  ja: '日本語のネイティブスピーカー。標準語、自然な速さと抑揚で、実際の会話やアナウンスのように話してください。',
  es: 'Hablante nativo de España, acento castellano peninsular. Ritmo natural de una conversación o anuncio real, entonación viva.',
};

/** OpenAI 'pcm' output: 24 kHz, 16-bit signed little-endian, mono. */
export const SAMPLE_RATE = 24000;
const PAUSE_SECONDS = 0.45;

/** Storage path that changes whenever the words, voices, instructions or model change. */
export async function audioPath(item: SpeakableItem, model: string): Promise<string> {
  const key = JSON.stringify({ lines: item.lines, voices: TTS_VOICES, instructions: TTS_INSTRUCTIONS[item.language], model });
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
  const hex = [...digest.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${item.id}/${hex}.wav`;
}

/** Joins PCM chunks with silence between them and adds a 44-byte WAV header. */
export function pcmToWav(chunks: Uint8Array[], sampleRate = SAMPLE_RATE, pauseSeconds = PAUSE_SECONDS): Uint8Array {
  const pause = Math.round(sampleRate * pauseSeconds) * 2;
  const dataBytes = chunks.reduce((n, c) => n + c.length, 0) + pause * Math.max(0, chunks.length - 1);
  const out = new Uint8Array(44 + dataBytes);
  const view = new DataView(out.buffer);
  const ascii = (offset: number, s: string) => [...s].forEach((ch, i) => view.setUint8(offset + i, ch.charCodeAt(0)));
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  ascii(36, 'data');
  view.setUint32(40, dataBytes, true);
  let offset = 44;
  chunks.forEach((chunk, i) => {
    out.set(chunk, offset);
    offset += chunk.length + (i < chunks.length - 1 ? pause : 0); // the pause stays zeroed: silence
  });
  return out;
}

/** Speaks every turn with its voice and returns one WAV file. */
export async function synthesize(item: SpeakableItem, model: string): Promise<Uint8Array> {
  const client = new OpenAI();
  try {
    const chunks: Uint8Array[] = [];
    for (const line of item.lines) {
      const res = await client.audio.speech.create({
        model,
        voice: TTS_VOICES[line.voice],
        input: line.text,
        instructions: TTS_INSTRUCTIONS[item.language],
        response_format: 'pcm',
      });
      const pcm = new Uint8Array(await res.arrayBuffer());
      if (pcm.length === 0) throw new HttpError(502, 'ai-error', 'The voice service returned no audio.');
      chunks.push(pcm.length % 2 ? pcm.slice(0, -1) : pcm);
    }
    return pcmToWav(chunks);
  } catch (err) {
    throw openaiError(err);
  }
}
