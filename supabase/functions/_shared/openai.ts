import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import type { z } from 'zod';

import { HttpError } from './http.ts';

/** Default model: OpenAI's balanced production tier. Override with the OPENAI_MODEL secret. */
export const DEFAULT_OPENAI_MODEL = 'gpt-6.2-sol';

export type Effort = 'low' | 'medium' | 'high';

/**
 * One structured-output call with the OpenAI Responses API. Parsed and validated
 * against the Zod schema by the SDK. store:false so learner text is not kept as a
 * stored response.
 */
export async function openaiStructuredCall<T>(opts: {
  schema: z.ZodType<T>;
  name: string;
  system: string;
  user: string;
  effort: Effort;
  maxTokens: number;
}): Promise<{ data: T; model: string }> {
  const client = new OpenAI();
  try {
    const res = await client.responses.parse({
      model: Deno.env.get('OPENAI_MODEL') || DEFAULT_OPENAI_MODEL,
      instructions: opts.system,
      input: opts.user,
      reasoning: { effort: opts.effort },
      max_output_tokens: opts.maxTokens,
      store: false,
      text: { format: zodTextFormat(opts.schema, opts.name) },
    });
    if (res.status === 'incomplete') {
      const reason = res.incomplete_details?.reason;
      if (reason === 'content_filter') throw new HttpError(422, 'refusal', 'The AI declined this request.');
      throw new HttpError(502, 'truncated', 'The AI response was cut off. Please try again.');
    }
    const refused = res.output.some(
      (item) => item.type === 'message' && item.content.some((c) => c.type === 'refusal'),
    );
    if (refused) throw new HttpError(422, 'refusal', 'The AI declined this request.');
    if (res.output_parsed === null || res.output_parsed === undefined) {
      throw new HttpError(502, 'bad-output', 'The AI response was not in the expected format. Please try again.');
    }
    return { data: res.output_parsed as T, model: res.model };
  } catch (err) {
    throw openaiError(err);
  }
}

/** Maps an OpenAI SDK error to a clear HttpError; anything else is returned unchanged. */
export function openaiError(err: unknown): unknown {
  if (err instanceof HttpError) return err;
  if (err instanceof OpenAI.RateLimitError) {
    // 429 covers two different problems: no credit on the account, or too many requests.
    console.error('OpenAI 429', err.code, err.message);
    if (err.code === 'insufficient_quota') {
      return new HttpError(503, 'ai-no-credit', 'The AI account has no credit left. The app owner needs to add credit.');
    }
    return new HttpError(503, 'busy', 'The AI is busy. Please try again in a minute.');
  }
  if (err instanceof OpenAI.NotFoundError || err instanceof OpenAI.PermissionDeniedError) {
    console.error('OpenAI model access error', err.status, err.message);
    return new HttpError(503, 'ai-model', 'The AI model is not available for this account. The app owner needs to check the model setting.');
  }
  if (err instanceof OpenAI.AuthenticationError) {
    console.error('OpenAI auth error');
    return new HttpError(503, 'ai-not-configured', 'AI feedback is not set up correctly');
  }
  if (err instanceof OpenAI.APIError) {
    console.error('OpenAI API error', err.status, err.message);
    return new HttpError(502, 'ai-error', 'The AI service failed. Please try again.');
  }
  return err;
}
