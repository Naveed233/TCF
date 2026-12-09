import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from 'ts-fsrs';

/** JSON-safe card (dates as ISO strings) for AsyncStorage and Postgres jsonb. */
export type StoredCard = {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: State;
  last_review: string | null;
};

export type ReviewKind = 'item' | 'word' | 'phrase';
export type ReviewCard = { id: string; kind: ReviewKind; refId: string; front: string; back: string; card: StoredCard };

const scheduler = fsrs(generatorParameters({ enable_fuzz: false }));

export function cardId(kind: ReviewKind, refId: string): string {
  return `${kind}:${refId}`;
}

function toStored(card: Card): StoredCard {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
  };
}

function fromStored(s: StoredCard): Card {
  return { ...s, due: new Date(s.due), last_review: s.last_review ? new Date(s.last_review) : undefined };
}

export function newReviewCard(kind: ReviewKind, refId: string, front: string, back: string, now: Date): ReviewCard {
  return { id: cardId(kind, refId), kind, refId, front, back, card: toStored(createEmptyCard(now)) };
}

export const GRADES = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy } as const;
export type GradeName = keyof typeof GRADES;

export function reviewCard(card: ReviewCard, grade: GradeName, now: Date): ReviewCard {
  const next = scheduler.next(fromStored(card.card), now, GRADES[grade] as Grade);
  return { ...card, card: toStored(next.card) };
}

export function isDue(card: ReviewCard, now: Date): boolean {
  return new Date(card.card.due).getTime() <= now.getTime();
}

export function dueCards(cards: readonly ReviewCard[], now: Date): ReviewCard[] {
  return cards.filter((c) => isDue(c, now)).sort((a, b) => a.card.due.localeCompare(b.card.due));
}
