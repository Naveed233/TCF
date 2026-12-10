/**
 * POST { setId, task, text, targetNclc } → { feedback, model, wordCount }
 * Grades one TCF writing task with the rubric. Stateless except for the daily quota;
 * the app stores the result.
 */
import { structuredCall } from '../_shared/ai.ts';
import { WRITING_SETS } from '../_shared/content.ts';
import { handler, HttpError, json, readBody } from '../_shared/http.ts';
import { writingGradePrompt } from '../_shared/prompts.ts';
import { GradeWritingRequest } from '../_shared/requests.ts';
import { requireUser, takeQuota } from '../_shared/supabase.ts';
import { FeedbackSchema, feedbackProblems } from '../_shared/synced/feedback.ts';
import { countWords } from '../_shared/synced/text.ts';

Deno.serve(
  handler(async (req) => {
    const user = await requireUser(req);
    const body = await readBody(req, GradeWritingRequest);
    const set = WRITING_SETS.find((s) => s.id === body.setId);
    if (!set) throw new HttpError(404, 'not-found', `Unknown writing set ${body.setId}`);
    const wordCount = countWords(body.text);
    if (wordCount < 5) throw new HttpError(400, 'too-short', 'Write at least a few sentences before asking for feedback.');

    await takeQuota(user.id, 'grade-writing');
    const { system, user: userMessage } = writingGradePrompt(set, body.task, body.text, body.targetNclc, wordCount);
    const { data, model } = await structuredCall({
      schema: FeedbackSchema,
      name: 'writing_feedback',
      system,
      user: userMessage,
      effort: 'high',
      maxTokens: 16000,
    });
    const problems = feedbackProblems('EE', data);
    if (problems.length) {
      console.error('Feedback failed checks', problems);
      throw new HttpError(502, 'bad-output', 'The AI feedback was incomplete. Please try again.');
    }
    return json({ feedback: data, model, wordCount });
  }),
);
