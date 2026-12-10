/**
 * POST { courseId, levelId, scenarioId, turns } → { reply, reply_en, correction, model }
 * V2: the AI conversation partner's next line in Japanese or Spanish (Spain), with an English
 * translation and an optional correction of the learner's last message.
 */
import { structuredCall } from '../_shared/ai.ts';
import { handler, HttpError, json, readBody } from '../_shared/http.ts';
import { partnerPrompt, PartnerReplySchema, PartnerTurnRequest } from '../_shared/partner.ts';
import { requireUser, takeQuota } from '../_shared/supabase.ts';

Deno.serve(
  handler(async (req) => {
    const user = await requireUser(req);
    const body = await readBody(req, PartnerTurnRequest);
    const { system, user: userMessage } = partnerPrompt(body);
    await takeQuota(user.id, 'partner-turn');
    const { data, model } = await structuredCall({
      schema: PartnerReplySchema,
      name: 'partner_reply',
      system,
      user: userMessage,
      effort: 'low',
      maxTokens: 2000,
    });
    if (!data.reply.trim()) throw new HttpError(502, 'bad-output', 'Your partner had nothing to say. Please try again.');
    return json({ ...data, model });
  }),
);
