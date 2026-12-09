/**
 * Conversation review numbers, measured in code (the AI only comments on them).
 */
import type { ExamTurn } from './examiner.ts';
import { countWords } from './text.ts';
import { EXAMINER_RULES } from './examiner.ts';

/** Very common words: a 3-word phrase made only of these is not worth flagging as repetition. */
const FILLER = new Set([
  'je', 'tu', 'il', 'elle', 'on', 'nous', 'vous', 'ils', 'elles', 'le', 'la', 'les', 'un', 'une', 'des', 'de', 'du',
  'et', 'à', 'a', 'en', 'est', 'que', 'qui', 'pas', 'ne', 'ce', 'c', 'ça', 'pour', 'dans', 'sur', 'au', 'aux', 'mais',
  'ou', 'donc', 'oui', 'non', 'très', 'plus', 'y', 'se', 'sa', 'son', 'ses', 'mon', 'ma', 'mes', 'l', 'd', 'j', 'qu',
]);

export type ConversationMetrics = {
  learnerTurns: number;
  totalLearnerWords: number;
  avgWordsPerTurn: number;
  shortAnswers: number;
  longestTurnWords: number;
  avgResponseDelayMs: number | null;
  questionsAsked: number;
  repeatedPhrases: string[];
};

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, ' ')
    .split(/[^\p{L}\p{N}-]+/u)
    .filter(Boolean);
}

const QUESTION_START = /^(est-ce|qu'|quel|quelle|quels|quelles|combien|comment|où|quand|pourquoi|qui|que|pourriez|pouvez|peut-on|y a-t-il|avez-vous|faut-il)/i;

export function conversationMetrics(turns: readonly ExamTurn[]): ConversationMetrics {
  const learner = turns.filter((t) => t.speaker === 'learner');
  const counts = learner.map((t) => countWords(t.text));
  const total = counts.reduce((a, b) => a + b, 0);
  const delays = learner.map((t) => t.responseDelayMs).filter((d): d is number => typeof d === 'number' && d >= 0);

  const grams = new Map<string, number>();
  for (const t of learner) {
    const w = words(t.text);
    const seen = new Set<string>();
    for (let i = 0; i + 2 < w.length; i++) {
      const gram = w.slice(i, i + 3);
      if (gram.every((x) => FILLER.has(x))) continue;
      const key = gram.join(' ');
      if (seen.has(key)) continue; // count each phrase once per turn
      seen.add(key);
      grams.set(key, (grams.get(key) ?? 0) + 1);
    }
  }
  const repeatedPhrases = [...grams.entries()]
    .filter(([, n]) => n >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k]) => k);

  const questionsAsked = learner.filter((t) => {
    const text = t.text.trim();
    return text.includes('?') || QUESTION_START.test(text);
  }).length;

  return {
    learnerTurns: learner.length,
    totalLearnerWords: total,
    avgWordsPerTurn: learner.length ? Math.round((total / learner.length) * 10) / 10 : 0,
    shortAnswers: counts.filter((c) => c < EXAMINER_RULES.shortAnswerWords).length,
    longestTurnWords: counts.length ? Math.max(...counts) : 0,
    avgResponseDelayMs: delays.length ? Math.round(delays.reduce((a, b) => a + b, 0) / delays.length) : null,
    questionsAsked,
    repeatedPhrases,
  };
}
