import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

function getSupabaseHost(url) {
  if (!url) return null;
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export const supabaseConfigStatus = {
  configured: Boolean(supabaseUrl && supabaseAnonKey),
  urlHost: getSupabaseHost(supabaseUrl),
  hasAnonKey: Boolean(supabaseAnonKey),
};

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;
