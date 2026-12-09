import * as Speech from 'expo-speech';
import { Platform } from 'react-native';

/** Speaks French with the device's voice (Canadian French when available). */
export function speakFrench(text: string, onDone?: () => void, rate = 0.95): void {
  Speech.stop().catch(() => undefined);
  Speech.speak(text, { language: 'fr-CA', rate, onDone, onStopped: onDone, onError: () => onDone?.() });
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
