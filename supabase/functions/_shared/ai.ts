/**
 * Picks the AI provider from the secrets that are set: OpenAI (OPENAI_API_KEY) first,
 * Claude (ANTHROPIC_API_KEY) otherwise. Functions call structuredCall only.
 */
import type { z } from 'zod';

import { structuredCall as claudeStructuredCall } from './claude.ts';
import { HttpError } from './http.ts';
import { openaiStructuredCall, type Effort } from './openai.ts';

export type Provider = 'openai' | 'anthropic';

export function pickProvider(env: { get(name: string): string | undefined }): Provider | null {
  if (env.get('OPENAI_API_KEY')) return 'openai';
  if (env.get('ANTHROPIC_API_KEY')) return 'anthropic';
  return null;
}

export function structuredCall<T>(opts: {
  schema: z.ZodType<T>;
  name: string;
  system: string;
  user: string;
  effort: Effort;
  maxTokens: number;
}): Promise<{ data: T; model: string }> {
  const provider = pickProvider(Deno.env);
  if (provider === 'openai') return openaiStructuredCall(opts);
  if (provider === 'anthropic') return claudeStructuredCall(opts);
  throw new HttpError(503, 'ai-not-configured', 'AI feedback is not set up yet');
}
