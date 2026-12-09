/** Accent keys for the on-screen bar (Android keyboards often hide them). */
export const ACCENT_KEYS = ['é', 'è', 'ê', 'à', 'â', 'ç', 'ô', 'î', 'ï', 'ù', 'û', 'ë', 'œ', 'É', 'À', 'Ç', '«', '»'] as const;

/**
 * Word count the way word processors do it: whitespace-separated tokens that contain
 * at least one letter or digit. "l'homme" is one word; a lone "!" or "«" is not.
 */
export function countWords(text: string): number {
  return text
    .split(/\s+/)
    .filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

export type RangeStatus = 'under' | 'ok' | 'over';

export function wordRangeStatus(count: number, [min, max]: readonly [number, number]): RangeStatus {
  if (count < min) return 'under';
  if (count > max) return 'over';
  return 'ok';
}

/** Split a passage into tappable tokens, keeping punctuation and spaces as separate parts. */
export function tokenize(text: string): { text: string; isWord: boolean }[] {
  const parts = text.match(/[\p{L}\p{N}’'-]+|[^\p{L}\p{N}’'-]+/gu) ?? [];
  return parts.map((p) => ({ text: p, isWord: /[\p{L}\p{N}]/u.test(p) }));
}

/** Normalise a tapped token to a lookup key: lower case, strip elided articles and edge punctuation. */
export function lookupKey(token: string): string {
  return token
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    .replace(/^(l|d|j|m|t|s|n|c|qu|jusqu|lorsqu|puisqu)['’]/u, '');
}

export function formatSeconds(total: number): string {
  const s = Math.max(0, Math.round(total));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}
