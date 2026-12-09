import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { HttpError } from './http.ts';
import { DAILY_LIMITS, type QuotaKind } from './limits.ts';

function env(...names: string[]): string {
  for (const name of names) {
    const value = Deno.env.get(name);
    if (value) return value;
  }
  throw new HttpError(500, 'config', `Missing server configuration (${names[0]})`);
}

/** Verifies the caller's JWT with Supabase Auth. Anonymous users are real users here. */
export async function requireUser(req: Request): Promise<{ id: string }> {
  const authorization = req.headers.get('Authorization');
  if (!authorization) throw new HttpError(401, 'unauthenticated', 'Sign-in required');
  const client = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY'), {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  });
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) throw new HttpError(401, 'unauthenticated', 'Sign-in required');
  return { id: data.user.id };
}

/** Service-role client: bypasses RLS. Only for quota and account deletion. */
export function serviceClient(): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY'), {
    auth: { persistSession: false },
  });
}

/** Takes one unit of today's quota or throws 429. */
export async function takeQuota(userId: string, kind: QuotaKind): Promise<void> {
  const { data, error } = await serviceClient().rpc('consume_ai_quota', {
    p_user: userId,
    p_kind: kind,
    p_limit: DAILY_LIMITS[kind],
  });
  if (error) {
    console.error('Quota check failed', error);
    throw new HttpError(500, 'quota-error', 'Could not check your daily limit');
  }
  if (data !== true) {
    throw new HttpError(429, 'quota', `Daily limit reached (${DAILY_LIMITS[kind]} per day). Try again tomorrow.`);
  }
}
