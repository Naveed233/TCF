import { z } from 'zod';

import { DIRECTIVE_KINDS } from './synced/feedback.ts';
import { MAX_TEXT_CHARS, MAX_TURN_CHARS, MAX_TURNS } from './limits.ts';

const Task = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const TargetNclc = z.number().int().min(4).max(10);

export const GradeWritingRequest = z.object({
  setId: z.string().max(80),
  task: Task,
  text: z.string().max(MAX_TEXT_CHARS),
  targetNclc: TargetNclc,
});

export const Turn = z.object({
  speaker: z.enum(['examiner', 'learner']),
  text: z.string().max(MAX_TURN_CHARS),
});

export const Turns = z.array(Turn).max(MAX_TURNS);

export const DirectiveRequest = z.object({
  kind: z.enum(DIRECTIVE_KINDS),
  focus: z.enum(['develop', 'detail', 'new-question']).optional(),
  twistId: z.string().max(80).optional(),
  followUpIndex: z.number().int().min(0).max(20).optional(),
});

export const ExaminerTurnRequest = z.object({
  task: Task,
  promptId: z.string().max(80),
  profileId: z.string().max(80),
  turns: Turns,
  directive: DirectiveRequest,
});

export const GradeSpeakingRequest = z.object({
  task: Task,
  promptId: z.string().max(80),
  profileId: z.string().max(80).nullable(),
  turns: Turns.min(1),
  targetNclc: TargetNclc,
  metrics: z.object({
    learnerTurns: z.number().int().min(0),
    avgWordsPerTurn: z.number().min(0),
    shortAnswers: z.number().int().min(0),
    avgResponseDelayMs: z.number().min(0).nullable(),
    questionsAsked: z.number().int().min(0),
    repeatedPhrases: z.array(z.string().max(100)).max(10),
  }),
});

export type DirectiveRequest = z.infer<typeof DirectiveRequest>;
export type Turn = z.infer<typeof Turn>;
