import { pickVoice } from '@/lib/speech';

// Hoisted above the import by babel-jest.
jest.mock('expo-speech', () => ({ getAvailableVoicesAsync: () => Promise.resolve([]), speak: jest.fn(), stop: () => Promise.resolve() }));

const v = (identifier: string, language: string, name = identifier, quality?: string) => ({ identifier, name, language, quality });

describe('pickVoice', () => {
  it('never picks a voice of another language', () => {
    expect(pickVoice([v('en', 'en-US', 'Samantha', 'Enhanced')], 'ja-JP')).toBeUndefined();
  });
  it('prefers a high-quality voice over an exact region match', () => {
    expect(pickVoice([v('mx', 'es-MX', 'Paulina'), v('g', 'es-US', 'Google español')], 'es-ES')).toBe('g');
  });
  it('prefers the exact region at equal quality', () => {
    expect(pickVoice([v('mx', 'es-MX'), v('es', 'es_ES')], 'es-ES')).toBe('es');
    expect(pickVoice([v('kyoko', 'ja-JP', 'Kyoko')], 'ja-JP')).toBe('kyoko');
  });
  it('matches a bare language tag such as "ar"', () => {
    expect(pickVoice([v('fr', 'fr-FR'), v('ar', 'ar-SA', 'Maged')], 'ar')).toBe('ar');
  });
  it('reads quality reported by the OS', () => {
    expect(pickVoice([v('a', 'ja-JP', 'Otoya'), v('b', 'ja-JP', 'Kyoko', 'Enhanced')], 'ja-JP')).toBe('b');
  });
});
