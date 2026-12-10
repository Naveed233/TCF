import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

type VoiceInfo = { identifier: string; name: string; language: string; quality?: string };

/**
 * Ranks device voices for French: higher-quality engines first ("Enhanced", "Premium",
 * "Natural", Google's), then Canadian, then European French. Non-French voices are excluded.
 */
export function pickFrenchVoice(voices: readonly VoiceInfo[]): string | undefined {
  const score = (v: VoiceInfo) => {
    const lang = v.language.toLowerCase().replace('_', '-');
    if (!lang.startsWith('fr')) return -1;
    let s = 1;
    if (/enhanced|premium|natural|neural|google/i.test(`${v.name} ${v.quality ?? ''}`)) s += 4;
    if (lang === 'fr-ca') s += 2;
    else if (lang === 'fr-fr') s += 1;
    return s;
  };
  let best: VoiceInfo | undefined;
  for (const v of voices) if (score(v) > (best ? score(best) : 0)) best = v;
  return best?.identifier;
}

// Looked up once. Some browsers never report their voices, so give up after 1.5 s.
let frenchVoice: string | undefined;
const voicesReady = Promise.race([
  Speech.getAvailableVoicesAsync().then((v) => {
    frenchVoice = pickFrenchVoice(v);
  }),
  new Promise<void>((resolve) => setTimeout(resolve, 1500)),
]).catch(() => undefined);
void voicesReady;

/** Speaks French with the best French voice on the device (language tag only if none found). */
export function speakFrench(text: string, onDone?: () => void, rate = 0.95): void {
  Speech.stop().catch(() => undefined);
  Speech.speak(text, {
    language: 'fr-CA',
    ...(frenchVoice ? { voice: frenchVoice } : null),
    rate,
    onDone,
    onStopped: onDone,
    onError: () => onDone?.(),
  });
}

export function stopSpeaking(): void {
  Speech.stop().catch(() => undefined);
}

type RecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

/** Browser speech recognition (Chrome/Edge). Audio is processed by the browser vendor's service. */
export function webRecognitionAvailable(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startWebRecognition(handlers: {
  onText: (text: string) => void;
  onEnd: () => void;
  onError: (message: string) => void;
}): (() => void) | null {
  if (!webRecognitionAvailable()) return null;
  const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition!;
  const rec = new Ctor();
  rec.lang = 'fr-CA';
  rec.interimResults = true;
  rec.continuous = true;
  rec.onresult = (e) => {
    let text = '';
    for (let i = 0; i < e.results.length; i++) text += e.results[i]![0]!.transcript;
    handlers.onText(text.trim());
  };
  rec.onerror = (e) => handlers.onError(e.error === 'not-allowed' ? 'Microphone permission was denied.' : 'Speech recognition stopped.');
  rec.onend = handlers.onEnd;
  rec.start();
  return () => rec.stop();
}
