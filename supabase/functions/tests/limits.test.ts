import { assertEquals } from 'jsr:@std/assert@1';

import { GLOBAL_DAILY_LIMIT_DEFAULT, globalDailyLimit } from '../_shared/limits.ts';

Deno.test('global AI cap defaults when the secret is missing or not a whole number', () => {
  for (const raw of [undefined, '', 'abc', '-5', '10.5', '1e3']) {
    assertEquals(globalDailyLimit(raw), GLOBAL_DAILY_LIMIT_DEFAULT, String(raw));
  }
});

Deno.test('global AI cap reads a whole number, and 0 turns AI off', () => {
  assertEquals(globalDailyLimit('200'), 200);
  assertEquals(globalDailyLimit(' 50 '), 50);
  assertEquals(globalDailyLimit('0'), 0);
});
