import { countWords, formatSeconds, lookupKey, tokenize, wordRangeStatus } from '../src/text';

describe('countWords', () => {
  it('counts whitespace-separated words', () => {
    expect(countWords('Bonjour à tous')).toBe(3);
  });
  it('ignores punctuation-only tokens (French spacing before ! ? : ;)', () => {
    expect(countWords('Bonjour ! Comment allez-vous ?')).toBe(3);
    expect(countWords('« Oui » , dit-il ;')).toBe(2);
  });
  it('counts elisions as one word', () => {
    expect(countWords("l'homme qu'il voit")).toBe(3);
  });
  it('handles empty and whitespace-only text', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   \n\t ')).toBe(0);
  });
});

describe('wordRangeStatus', () => {
  it('flags under, ok and over', () => {
    expect(wordRangeStatus(59, [60, 120])).toBe('under');
    expect(wordRangeStatus(60, [60, 120])).toBe('ok');
    expect(wordRangeStatus(120, [60, 120])).toBe('ok');
    expect(wordRangeStatus(121, [60, 120])).toBe('over');
  });
});

describe('tokenize and lookupKey', () => {
  it('keeps the original text when tokens are joined', () => {
    const text = "L'appartement est grand, n'est-ce pas ?";
    expect(tokenize(text).map((t) => t.text).join('')).toBe(text);
  });
  it('marks words and non-words', () => {
    expect(tokenize('Oui, merci.').filter((t) => t.isWord).map((t) => t.text)).toEqual(['Oui', 'merci']);
  });
  it('normalises tapped words for lookup', () => {
    expect(lookupKey("L'appartement")).toBe('appartement');
    expect(lookupKey('Pourquoi?')).toBe('pourquoi');
    expect(lookupKey("qu'il")).toBe('il');
  });
});

describe('formatSeconds', () => {
  it('formats m:ss', () => {
    expect(formatSeconds(0)).toBe('0:00');
    expect(formatSeconds(210)).toBe('3:30');
    expect(formatSeconds(-5)).toBe('0:00');
  });
});
