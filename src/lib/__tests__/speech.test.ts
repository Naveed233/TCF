import { pickFrenchVoice } from '@/lib/speech';

// Hoisted above the import by babel-jest.
jest.mock('expo-speech', () => ({ getAvailableVoicesAsync: () => Promise.resolve([]), speak: jest.fn(), stop: () => Promise.resolve() }));

const v = (identifier: string, language: string, name = identifier, quality?: string) => ({ identifier, name, language, quality });

describe('pickFrenchVoice', () => {
  it('never picks a non-French voice', () => {
    expect(pickFrenchVoice([v('en', 'en-US', 'Samantha', 'Enhanced')])).toBeUndefined();
  });
  it('prefers a high-quality French voice over region', () => {
    expect(pickFrenchVoice([v('ca', 'fr-CA', 'Amélie'), v('g', 'fr-FR', 'Google français')])).toBe('g');
  });
  it('prefers Canadian, then European French, at equal quality', () => {
    expect(pickFrenchVoice([v('be', 'fr-BE'), v('fr', 'fr-FR'), v('ca', 'fr_CA')])).toBe('ca');
    expect(pickFrenchVoice([v('be', 'fr-BE'), v('fr', 'fr-FR')])).toBe('fr');
  });
  it('reads quality reported by the OS', () => {
    expect(pickFrenchVoice([v('a', 'fr-FR', 'Thomas'), v('b', 'fr-FR', 'Audrey', 'Enhanced')])).toBe('b');
  });
});
