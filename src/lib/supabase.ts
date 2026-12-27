import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(value: string): string {
  const cleaned = value.trim().replace(/^["']|["']$/g, '').trim();
  if (!cleaned || cleaned.includes('TU-PROYECTO')) return '';
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    // Keep only the base origin (e.g. https://xxxx.supabase.co) so pasted paths
    // like /rest/v1 or /auth/v1 do not break SDK requests.
    return parsed.origin;
  } catch {
    return '';
  }
}

function normalizeAnonKey(value: string): string {
  const cleaned = value.trim().replace(/^["']|["']$/g, '').trim();
  if (!cleaned || cleaned.includes('TU_SUPABASE_ANON_KEY')) return '';
  return cleaned;
}

const supabaseUrl = normalizeSupabaseUrl(
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) || ''
);
const supabaseAnonKey = normalizeAnonKey(
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || ''
);

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
