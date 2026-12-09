/**
 * Supabase connection. The app works offline without it (local progress, offline
 * examiner for tasks 1 and 3); AI feedback and the AI examiner need it.
 * Config: EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY (public values).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

if (Platform.OS !== 'web') {
  require('react-native-url-polyfill/auto');
}

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const backendConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient | null {
  if (!backendConfigured) return null;
  if (!client) {
    client = createClient(url!, key!, {
      auth: {
        storage: Platform.OS === 'web' ? undefined : AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

/** Signs in anonymously on first use; returns the user id or null when offline/failed. */
export async function ensureSession(): Promise<string | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: signedIn, error } = await sb.auth.signInAnonymously();
  if (error) {
    console.warn('Anonymous sign-in failed', error.message);
    return null;
  }
  return signedIn.user?.id ?? null;
}

export type ApiError = { code: string; message: string };
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

export const OFFLINE_ERROR: ApiError = {
  code: 'offline-mode',
  message: 'AI features need the server, which is not set up in this build yet.',
};

/** Calls an Edge Function and normalises every failure into { code, message }. */
export async function callFunction<T>(name: string, body: Record<string, unknown>): Promise<ApiResult<T>> {
  const sb = supabase();
  if (!sb) return { ok: false, error: OFFLINE_ERROR };
  const userId = await ensureSession();
  if (!userId) return { ok: false, error: { code: 'auth', message: 'Could not connect your account. Check your connection.' } };
  const { data, error } = await sb.functions.invoke(name, { body });
  if (!error) return { ok: true, data: data as T };
  // FunctionsHttpError carries the response; our functions return { error: { code, message } }.
  const context = (error as { context?: Response }).context;
  if (context && typeof context.json === 'function') {
    try {
      const payload = (await context.json()) as { error?: ApiError };
      if (payload.error) return { ok: false, error: payload.error };
    } catch {
      // fall through
    }
  }
  return { ok: false, error: { code: 'network', message: 'Could not reach the server. Check your connection.' } };
}

/** Best-effort copy of a row to Supabase (RLS scopes it to the user). Local data stays the source of truth. */
export async function syncInsert(table: string, row: Record<string, unknown>): Promise<void> {
  const sb = supabase();
  if (!sb) return;
  const userId = await ensureSession();
  if (!userId) return;
  const { error } = await sb.from(table).upsert(row);
  if (error) console.warn(`Sync to ${table} failed`, error.message);
}

export async function deleteAccount(): Promise<ApiResult<{ deleted: true }>> {
  const result = await callFunction<{ deleted: true }>('delete-account', {});
  if (result.ok) await supabase()?.auth.signOut();
  return result;
}
