/**
 * POST { task, promptId, profileId, turns, targetNclc, metrics } → { feedback, model }
 * Grades a speaking practice (examiner conversation or solo answer) from its transcript.
 */
import { structuredCall } from '../_shared/ai.ts';
import { SPEAKING_PROMPTS } from '../_shared/content.ts';
import { handler, HttpError, json, readBody } from '../_shared/http.ts';
import { speakingGradePrompt } from '../_shared/prompts.ts';
import { GradeSpeakingRequest } from '../_shared/requests.ts';
import { requireUser, takeQuota } from '../_shared/supabase.ts';
import { feedbackProblems, SpeakingFeedbackSchema } from '../_shared/synced/feedback.ts';
import { countWords } from '../_shared/synced/text.ts';

Deno.serve(
  handler(async (req) => {
    const user = await requireUser(req);
    const body = await readBody(req, GradeSpeakingRequest);
    const prompt = SPEAKING_PROMPTS.find((p) => p.id === body.promptId);
    if (!prompt || prompt.task !== body.task) throw new HttpError(404, 'not-found', `Unknown task ${body.task} prompt ${body.promptId}`);
    const learnerWords = body.turns.filter((t) => t.speaker === 'learner').reduce((n, t) => n + countWords(t.text), 0);
    if (learnerWords < 10) throw new HttpError(400, 'too-short', 'Say a bit more before asking for feedback.');

    await takeQuota(user.id, 'grade-speaking');
    const { system, user: userMessage } = speakingGradePrompt({
      task: body.task,
      prompt,
      turns: body.turns,
      targetNclc: body.targetNclc,
      metrics: body.metrics,
    });
    const { data, model } = await structuredCall({
      schema: SpeakingFeedbackSchema,
      name: 'speaking_feedback',
      system,
      user: userMessage,
      effort: 'high',
      maxTokens: 16000,
    });
    const problems = feedbackProblems('EO', data);
    if (data.moments.length > 6) problems.push('at most 6 moments');
    if (problems.length) {
      console.error('Feedback failed checks', problems);
      throw new HttpError(502, 'bad-output', 'The AI feedback was incomplete. Please try again.');
    }
    return json({ feedback: data, model });
  }),
);
