import { assertEquals } from 'jsr:@std/assert@1';

import { pickProvider } from '../_shared/ai.ts';

const env = (vars: Record<string, string>) => ({ get: (name: string) => vars[name] });

Deno.test('OpenAI is used when its key is set, even if a Claude key is also set', () => {
  assertEquals(pickProvider(env({ OPENAI_API_KEY: 'x' })), 'openai');
  assertEquals(pickProvider(env({ OPENAI_API_KEY: 'x', ANTHROPIC_API_KEY: 'y' })), 'openai');
});

Deno.test('Claude is used when only its key is set', () => {
  assertEquals(pickProvider(env({ ANTHROPIC_API_KEY: 'y' })), 'anthropic');
});

Deno.test('no key means AI is not configured', () => {
  assertEquals(pickProvider(env({})), null);
  assertEquals(pickProvider(env({ OPENAI_API_KEY: '' })), null);
});
