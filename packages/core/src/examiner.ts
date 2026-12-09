/**
 * Turn-based AI examiner: the rules. Code decides what the examiner does next
 * (open, follow up, answer, fire a twist, challenge, interrupt, close); the model
 * only writes the words for that move. Grading never depends on the profile.
 */
import { TASK_SPECS } from './reference.ts';
import type { ExaminerProfile, SpeakingPrompt } from './schemas.ts';
import { countWords } from './text.ts';

export type Speaker = 'examiner' | 'learner';
export type ExamTurn = { speaker: Speaker; text: string; at: string; responseDelayMs?: number | null };

export type Directive =
  | { kind: 'open' }
  | { kind: 'follow-up'; focus: 'develop' | 'detail' | 'new-question' }
  | { kind: 'interrupt' }
  | { kind: 'answer' }
  | { kind: 'twist'; twistId: string }
  | { kind: 'challenge'; followUp: string }
  | { kind: 'close' };

export const EXAMINER_RULES = {
  /** A learner turn shorter than this asks for development. */
  shortAnswerWords: 12,
  /** Close the conversation when this little time is left. */
  closeWhenSecondsLeft: 10,
  /** Task 2: first twist after this many learner turns, then one every N turns. */
  firstTwistAfterLearnerTurns: 2,
  twistEveryLearnerTurns: 3,
  /** Hard stop on examiner turns (cost and runaway protection). */
  maxExaminerTurns: 24,
  /** Max characters of one learner turn sent to the model. */
  maxLearnerChars: 2000,
} as const;

export type ExamTask = 1 | 2 | 3;

export function speakingTiming(task: ExamTask): { prepSeconds: number; talkSeconds: number } {
  const spec = TASK_SPECS.speaking.tasks.find((t) => t.task === task);
  if (!spec) throw new RangeError(`No speaking spec for task ${task}`);
  return { prepSeconds: spec.prepSeconds, talkSeconds: spec.talkSeconds };
}

export type DirectiveInput = {
  task: ExamTask;
  profile: ExaminerProfile;
  prompt: SpeakingPrompt;
  turns: readonly ExamTurn[];
  elapsedSeconds: number;
  firedTwistIds: readonly string[];
  challengesUsed: number;
};

export function nextDirective(input: DirectiveInput): Directive {
  const { task, profile, prompt, turns, elapsedSeconds } = input;
  if (prompt.task !== task) throw new Error(`Prompt ${prompt.id} is for task ${prompt.task}, not ${task}`);
  if (turns.length === 0) return { kind: 'open' };

  const last = turns[turns.length - 1]!;
  if (last.speaker !== 'learner') throw new Error('Waiting for the learner: the last turn is the examiner’s');

  const { talkSeconds } = speakingTiming(task);
  const examinerTurns = turns.filter((t) => t.speaker === 'examiner').length;
  if (elapsedSeconds >= talkSeconds - EXAMINER_RULES.closeWhenSecondsLeft) return { kind: 'close' };
  if (examinerTurns >= EXAMINER_RULES.maxExaminerTurns) return { kind: 'close' };

  const words = countWords(last.text);
  const learnerTurns = turns.filter((t) => t.speaker === 'learner').length;

  if (task === 1) {
    if (profile.interruptAfterWords !== null && words > profile.interruptAfterWords) return { kind: 'interrupt' };
    if (words < EXAMINER_RULES.shortAnswerWords) return { kind: 'follow-up', focus: 'develop' };
    return { kind: 'follow-up', focus: profile.id === 'curious' ? 'detail' : 'new-question' };
  }

  if (task === 2) {
    const twists = prompt.roleplay?.twists ?? [];
    const next = twists.find((t) => !input.firedTwistIds.includes(t.id));
    const due =
      EXAMINER_RULES.firstTwistAfterLearnerTurns + input.firedTwistIds.length * EXAMINER_RULES.twistEveryLearnerTurns;
    if (next && learnerTurns >= due) return { kind: 'twist', twistId: next.id };
    return { kind: 'answer' };
  }

  // Task 3: listen, ask for development when short, otherwise push back with the next angle.
  if (words < EXAMINER_RULES.shortAnswerWords) return { kind: 'follow-up', focus: 'develop' };
  const followUp = prompt.followUps[input.challengesUsed];
  if (followUp) return { kind: 'challenge', followUp };
  return { kind: 'follow-up', focus: 'develop' };
}

/** Applies a directive to the session state the engine tracks. */
export function afterDirective(
  state: { firedTwistIds: string[]; challengesUsed: number },
  directive: Directive,
): { firedTwistIds: string[]; challengesUsed: number } {
  if (directive.kind === 'twist') return { ...state, firedTwistIds: [...state.firedTwistIds, directive.twistId] };
  if (directive.kind === 'challenge') return { ...state, challengesUsed: state.challengesUsed + 1 };
  return state;
}
