/**
 * V2: conversation scenarios for the AI partner. Original, AI-drafted, not yet reviewed.
 * `minLevel` is the first level the scenario suits; it stays available at higher levels.
 */
import type { CourseId } from './courses.ts';

export type Scenario = {
  id: string;
  minLevel: string;
  title: string;
  /** The situation, in English, given to the AI partner and shown to the learner. */
  setup: string;
};

export type ConversationCourse = Extract<CourseId, 'ja' | 'es'>;

export const FREE_TALK_ID = 'free';

export const SCENARIOS: Record<ConversationCourse, readonly Scenario[]> = {
  ja: [
    { id: 'ja-colleague', minLevel: 'N3', title: 'Meet a new colleague', setup: 'You are a friendly colleague at a company in Tokyo meeting the learner on their first day. Ask about their background, work and hobbies.' },
    { id: 'ja-restaurant', minLevel: 'N3', title: 'Order at a restaurant', setup: 'You are a waiter at an izakaya. Take the order, recommend dishes and ask about allergies and drinks.' },
    { id: 'ja-weekend', minLevel: 'N3', title: 'Plan the weekend', setup: 'You are a friend making plans for the weekend: where to go, when and how to meet, what to do if it rains.' },
    { id: 'ja-doctor', minLevel: 'N3', title: 'At the clinic', setup: 'You are a doctor at a small clinic. Ask about symptoms, since when, and give simple advice.' },
    { id: 'ja-remote-work', minLevel: 'N2', title: 'Opinions on remote work', setup: 'You are a coworker discussing the pros and cons of remote work. Ask for the learner’s opinion and reasons, and offer a different view.' },
    { id: 'ja-society', minLevel: 'N1', title: 'Social issues', setup: 'You are a well-read friend discussing an issue in Japanese society, such as the ageing population. Ask for causes, consequences and solutions.' },
  ],
  es: [
    { id: 'es-intro', minLevel: 'A1', title: 'Introduce yourself', setup: 'You meet the learner at a language exchange in Madrid. Ask their name, where they are from, what they do and what they like.' },
    { id: 'es-cafe', minLevel: 'A1', title: 'Breakfast at a café', setup: 'You are a waiter at a café in Spain. Take a breakfast order (café con leche, tostada, zumo) and say the price.' },
    { id: 'es-directions', minLevel: 'A2', title: 'Ask for directions', setup: 'You are a local in Barcelona. The learner is looking for a metro station and a pharmacy; give simple directions.' },
    { id: 'es-last-weekend', minLevel: 'A2', title: 'Last weekend', setup: 'You are a friend asking what the learner did last weekend; tell them about yours too (past tenses).' },
    { id: 'es-flat', minLevel: 'B1', title: 'Rent a flat', setup: 'You are renting out a flat (piso) in Valencia. Answer questions about rent, bills, the neighbourhood and when they can visit.' },
    { id: 'es-tourism', minLevel: 'B2', title: 'Debate: tourism in Spain', setup: 'You are a friend debating whether mass tourism helps or harms Spanish cities. Ask for the learner’s arguments and challenge them politely.' },
  ],
};

/** Scenarios available at a level (those whose first level is at or below it). */
export function scenariosFor(course: ConversationCourse, levelId: string, levels: readonly { id: string }[]): Scenario[] {
  const rank = (id: string) => levels.findIndex((l) => l.id === id);
  const current = rank(levelId);
  return SCENARIOS[course].filter((s) => rank(s.minLevel) <= current);
}
