import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://dvmufututcxyanfovikm.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  || 'sb_publishable_SLYw8G5BqYlbUgB793AXfA_jEXCmX93';

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}

export function isSchemaMissing(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const message = (error.message ?? '').toLowerCase();
  return code === '42P01'
    || code === 'PGRST205'
    || code === 'PGRST204'
    || message.includes('does not exist')
    || message.includes('could not find the table')
    || message.includes('schema cache');
}

export const SCHEMA_MISSING_IS = 'Gagnagrunnurinn er ekki tilbúinn enn. Veðurgluggi virkar áfram án innskráningar, og gögn vistast í vafranum.';
