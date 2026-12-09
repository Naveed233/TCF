/**
 * AI feedback contract for writing (EE) and speaking (EO).
 * Shared by the app and the Supabase Edge Functions (Deno), so this file imports only zod.
 * The AI fills these fields; deterministic code (rubric.ts) derives the overall band,
 * the priority criterion and the NCLC estimate.
 */
import { z } from 'zod';

export const CRITERIA_IDS = {
  EE: ['task', 'organisation', 'vocabulary', 'grammar'],
  EO: ['task', 'fluency', 'language', 'interaction'],
} as const;

export const ERROR_CATEGORIES = [
  'grammar',
  'vocabulary',
  'spelling',
  'register',
  'organisation',
  'task',
  'pronunciation',
] as const;

export const CriterionScoreSchema = z.object({
  id: z.string(),
  band: z.number().int().min(1).max(5),
  comment: z.string(),
});

export const ErrorNoteSchema = z.object({
  quote: z.string(),
  correction: z.string(),
  explanation: z.string(),
  category: z.enum(ERROR_CATEGORIES),
});

export const FeedbackSchema = z.object({
  criteria: z.array(CriterionScoreSchema),
  errors: z.array(ErrorNoteSchema),
  strengths: z.array(z.string()),
  selfCorrectHint: z.string(),
  improvedAnswer: z.string(),
  summary: z.string(),
});

export type Feedback = z.infer<typeof FeedbackSchema>;
export type FeedbackSkill = keyof typeof CRITERIA_IDS;

export const MAX_ERRORS = 8;
export const MAX_STRENGTHS = 3;

/**
 * Checks the parts JSON Schema cannot express for us: exactly the four criteria of the
 * skill, each once, and list caps. Returns a list of problems (empty = valid).
 */
export function feedbackProblems(skill: FeedbackSkill, feedback: Feedback): string[] {
  const problems: string[] = [];
  const expected = CRITERIA_IDS[skill];
  const ids = feedback.criteria.map((c) => c.id);
  if (ids.length !== expected.length || expected.some((id) => !ids.includes(id))) {
    problems.push(`criteria must be exactly: ${expected.join(', ')}; got: ${ids.join(', ')}`);
  }
  if (feedback.errors.length > MAX_ERRORS) problems.push(`at most ${MAX_ERRORS} errors`);
  if (feedback.strengths.length > MAX_STRENGTHS) problems.push(`at most ${MAX_STRENGTHS} strengths`);
  if (feedback.improvedAnswer.trim().length === 0) problems.push('improvedAnswer is empty');
  return problems;
}

export const WordLookupSchema = z.object({
  lemma: z.string(),
  partOfSpeech: z.string(),
  meaningInContext: z.string(),
  otherMeanings: z.array(z.string()),
  example: z.string(),
  exampleTranslation: z.string(),
});

export type WordLookup = z.infer<typeof WordLookupSchema>;

export const MOMENT_KINDS = ['froze', 'repeated', 'short', 'off-topic', 'misunderstood', 'filler', 'good-recovery'] as const;

/** Speaking feedback = rubric feedback + "conversation review" moments quoted from the transcript. */
export const SpeakingFeedbackSchema = FeedbackSchema.extend({
  moments: z.array(
    z.object({
      quote: z.string(),
      kind: z.enum(MOMENT_KINDS),
      tip: z.string(),
    }),
  ),
});

export type SpeakingFeedback = z.infer<typeof SpeakingFeedbackSchema>;

/** What the examiner model returns for one turn. */
export const ExaminerReplySchema = z.object({
  utterance: z.string(),
});

export type ExaminerReply = z.infer<typeof ExaminerReplySchema>;

export const DIRECTIVE_KINDS = ['open', 'follow-up', 'interrupt', 'answer', 'twist', 'challenge', 'close'] as const;
