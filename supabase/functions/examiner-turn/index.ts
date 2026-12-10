/**
 * POST { task, promptId, profileId, turns, directive } → { utterance, model }
 * Writes the examiner's next line. The app's rule engine decides the move
 * (directive); twist and follow-up text come from bundled content, never the client.
 */
import { structuredCall } from '../_shared/ai.ts';
import { EXAMINERS, SPEAKING_PROMPTS } from '../_shared/content.ts';
import { handler, HttpError, json, readBody } from '../_shared/http.ts';
import { examinerPrompt } from '../_shared/prompts.ts';
import { ExaminerTurnRequest } from '../_shared/requests.ts';
import { requireUser, takeQuota } from '../_shared/supabase.ts';
import { ExaminerReplySchema } from '../_shared/synced/feedback.ts';

Deno.serve(
  handler(async (req) => {
    const user = await requireUser(req);
    const body = await readBody(req, ExaminerTurnRequest);
    const prompt = SPEAKING_PROMPTS.find((p) => p.id === body.promptId);
    const profile = EXAMINERS.find((p) => p.id === body.profileId);
    if (!prompt) throw new HttpError(404, 'not-found', `Unknown prompt ${body.promptId}`);
    if (!profile) throw new HttpError(404, 'not-found', `Unknown examiner ${body.profileId}`);
    const last = body.turns[body.turns.length - 1];
    if (body.directive.kind !== 'open' && last?.speaker !== 'learner') {
      throw new HttpError(400, 'bad-request', 'The examiner speaks after the learner');
    }

    const { system, user: userMessage } = examinerPrompt({
      task: body.task,
      profile,
      prompt,
      turns: body.turns,
      directive: body.directive,
    });
    await takeQuota(user.id, 'examiner-turn');
    const { data, model } = await structuredCall({
      schema: ExaminerReplySchema,
      name: 'examiner_reply',
      system,
      user: userMessage,
      effort: 'low',
      maxTokens: 4000,
    });
    const utterance = data.utterance.trim();
    if (!utterance) throw new HttpError(502, 'bad-output', 'The examiner had nothing to say. Please try again.');
    return json({ utterance, model });
  }),
);
