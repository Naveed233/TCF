import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

type VoiceInfo = { identifier: string; name: string; language: string; quality?: string };

/**
 * Picks the best device voice for a locale (e.g. "ja-JP", "es-ES", "ar"): only voices of that
 * language; higher-quality engines first ("Enhanced", "Premium", "Natural", Google's), then an
 * exact region match.
 */
export function pickVoice(voices: readonly VoiceInfo[], locale: string): string | undefined {
  const want = locale.toLowerCase().replace('_', '-');
  const lang = want.split('-')[0]!;
  const score = (v: VoiceInfo) => {
    const l = v.language.toLowerCase().replace('_', '-');
    if (l.split('-')[0] !== lang) return -1;
    let s = 1;
    if (/enhanced|premium|natural|neural|google/i.test(`${v.name} ${v.quality ?? ''}`)) s += 4;
    if (l === want) s += 2;
    return s;
  };
  let best: VoiceInfo | undefined;
  for (const v of voices) if (score(v) > (best ? score(best) : 0)) best = v;
  return best?.identifier;
}

// Looked up once. Some browsers never report their voices, so give up after 1.5 s.
let deviceVoices: VoiceInfo[] = [];
void Promise.race([
  Speech.getAvailableVoicesAsync().then((v) => {
    deviceVoices = v;
  }),
  new Promise<void>((resolve) => setTimeout(resolve, 1500)),
]).catch(() => undefined);

/** Speaks text with the best device voice for the locale (language tag only if none found). */
export function speakText(text: string, locale: string, onDone?: () => void, rate = 0.95): void {
  const voice = pickVoice(deviceVoices, locale);
  Speech.stop().catch(() => undefined);
  Speech.speak(text, { language: locale, ...(voice ? { voice } : null), rate, onDone, onStopped: onDone, onError: () => onDone?.() });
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

export function startWebRecognition(locale: string, handlers: {
  onText: (text: string) => void;
  onEnd: () => void;
  onError: (message: string) => void;
}): (() => void) | null {
  if (!webRecognitionAvailable()) return null;
  const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition!;
  const rec = new Ctor();
  rec.lang = locale;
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
