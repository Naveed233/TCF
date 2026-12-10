import { assert, assertEquals, assertNotEquals } from 'jsr:@std/assert@1';

import { CO_ITEMS } from '../_shared/content.ts';
import { audioPath, pcmToWav, SAMPLE_RATE } from '../_shared/tts.ts';

Deno.test('WAV header describes 24 kHz 16-bit mono PCM and the right length', () => {
  const a = new Uint8Array([1, 2, 3, 4]);
  const b = new Uint8Array([5, 6]);
  const wav = pcmToWav([a, b], SAMPLE_RATE, 0.001); // 24 samples of silence = 48 bytes
  const view = new DataView(wav.buffer);
  const text = (o: number, n: number) => new TextDecoder().decode(wav.slice(o, o + n));
  assertEquals(text(0, 4), 'RIFF');
  assertEquals(text(8, 4), 'WAVE');
  assertEquals(view.getUint16(20, true), 1); // PCM
  assertEquals(view.getUint16(22, true), 1); // mono
  assertEquals(view.getUint32(24, true), 24000);
  assertEquals(view.getUint16(34, true), 16);
  assertEquals(view.getUint32(40, true), 4 + 48 + 2);
  assertEquals(wav.length, 44 + 54);
  assertEquals([...wav.slice(44, 48)], [1, 2, 3, 4]);
  assert(wav.slice(48, 96).every((x) => x === 0), 'pause between turns is silence');
  assertEquals([...wav.slice(96)], [5, 6]);
});

Deno.test('one turn gets no pause', () => {
  assertEquals(pcmToWav([new Uint8Array([9, 9])]).length, 46);
});

Deno.test('audio path is stable, and changes with the words, the language or the model', async () => {
  const fr = CO_ITEMS[0]!;
  const item = { id: fr.id, lines: fr.lines, language: 'fr' as const };
  const path = await audioPath(item, 'gpt-4o-mini-tts');
  assert(path.startsWith(`${item.id}/`) && path.endsWith('.wav'));
  assertEquals(await audioPath(item, 'gpt-4o-mini-tts'), path);
  assertNotEquals(await audioPath(item, 'other-model'), path);
  const edited = { ...item, lines: [{ ...item.lines[0]!, text: item.lines[0]!.text + ' Merci.' }] };
  assertNotEquals(await audioPath(edited, 'gpt-4o-mini-tts'), path);
  assertNotEquals(await audioPath({ ...item, language: 'es' }, 'gpt-4o-mini-tts'), path);
});

Deno.test('every listening item has speaker lines with a known voice', () => {
  assertEquals(CO_ITEMS.length, 12);
  for (const item of CO_ITEMS) {
    assert(item.lines.length >= 1, item.id);
    for (const line of item.lines) assert(line.voice === 'female' || line.voice === 'male', item.id);
  }
});
