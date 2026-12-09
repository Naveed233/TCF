import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { z } from 'zod';

import { HttpError } from './http.ts';
import { MODEL } from './limits.ts';

type Effort = 'low' | 'medium' | 'high';

/**
 * One structured-output call. Claude Opus 5.5 with adaptive thinking (default),
 * explicit effort, and server-side refusal fallback. Returns the parsed object or
 * throws an HttpError the client can show.
 */
export async function structuredCall<T>(opts: {
  schema: z.ZodType<T>;
  system: string;
  user: string;
  effort: Effort;
  maxTokens: number;
}): Promise<{ data: T; model: string }> {
  if (!Deno.env.get('ANTHROPIC_API_KEY')) throw new HttpError(503, 'ai-not-configured', 'AI feedback is not set up yet');
  const client = new Anthropic();
  try {
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: opts.maxTokens,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: opts.system,
      messages: [{ role: 'user', content: opts.user }],
      output_config: { effort: opts.effort, format: betaZodOutputFormat(opts.schema) },
    });
    if (res.stop_reason === 'refusal') throw new HttpError(422, 'refusal', 'The AI declined this request.');
    if (res.stop_reason === 'max_tokens') throw new HttpError(502, 'truncated', 'The AI response was cut off. Please try again.');
    if (res.parsed_output === null || res.parsed_output === undefined) {
      throw new HttpError(502, 'bad-output', 'The AI response was not in the expected format. Please try again.');
    }
    return { data: res.parsed_output as T, model: res.model };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (err instanceof Anthropic.RateLimitError) throw new HttpError(503, 'busy', 'The AI is busy. Please try again in a minute.');
    if (err instanceof Anthropic.AuthenticationError) {
      console.error('Anthropic auth error');
      throw new HttpError(503, 'ai-not-configured', 'AI feedback is not set up correctly');
    }
    if (err instanceof Anthropic.APIError) {
      console.error('Anthropic API error', err.status, err.message);
      throw new HttpError(502, 'ai-error', 'The AI service failed. Please try again.');
    }
    throw err;
  }
}
