/**
 * V2: checks a spoken attempt (from browser speech recognition) against the sentence the learner
 * was asked to say. Deterministic and forgiving: case, accents and punctuation are ignored, word
 * order does not matter, and Spanish number words match the digits recognisers usually return
 * ("treinta" ↔ "30").
 */

const UNITS: Record<string, number> = {
  cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20,
};
const TENS: Record<string, number> = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };

/** Share of the target's words that must be heard. */
export const SPOKEN_PASS = 0.6;

/** Lower case, no accents or punctuation, Spanish number words as digits, one digit per token. */
export function spokenTokens(text: string): string[] {
  const words = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i]!;
    const tens = TENS[w];
    if (tens !== undefined) {
      const unit = words[i + 1] === 'y' ? UNITS[words[i + 2] ?? ''] : undefined;
      if (unit !== undefined && unit >= 1 && unit <= 9) {
        out.push(String(tens + unit));
        i += 2;
      } else out.push(String(tens));
    } else out.push(UNITS[w] !== undefined ? String(UNITS[w]) : w);
  }
  // "612" and "seis uno dos" both become 6 · 1 · 2.
  return out.flatMap((t) => (/^\d+$/.test(t) ? t.split('') : [t]));
}

export type SpokenCheck = { score: number; ok: boolean; missing: string[] };

export function checkSpoken(target: string, heard: string): SpokenCheck {
  const want = spokenTokens(target);
  const pool = spokenTokens(heard);
  const missing: string[] = [];
  for (const t of want) {
    const i = pool.indexOf(t);
    if (i >= 0) pool.splice(i, 1);
    else missing.push(t);
  }
  const score = want.length ? (want.length - missing.length) / want.length : 0;
  return { score, ok: want.length > 0 && score >= SPOKEN_PASS, missing };
}
