/**
 * Supabase Configuration for BijliHisab
 * You can either fill in your project URL & anon key here,
 * or paste them directly in the "Supabase Setup" panel on the Sign In screen.
 */
export const DEFAULT_SUPABASE_URL = 'https://yuzidilkeoutqvweixzm.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_NgeXaoqrZGfYiUInjcDyyA_qtYAoYGH';

const SUPABASE_CFG_KEY = 'cg_supabase_config_v1';

export function getSupabaseConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(SUPABASE_CFG_KEY) || '{}');
    const url = (saved.url || DEFAULT_SUPABASE_URL || '').trim();
    const anonKey = (saved.anonKey || DEFAULT_SUPABASE_ANON_KEY || '').trim();
    return { url, anonKey, configured: Boolean(url && anonKey) };
  } catch {
    return {
      url: DEFAULT_SUPABASE_URL,
      anonKey: DEFAULT_SUPABASE_ANON_KEY,
      configured: Boolean(DEFAULT_SUPABASE_URL && DEFAULT_SUPABASE_ANON_KEY),
    };
  }
}

export function saveSupabaseConfig(url, anonKey) {
  localStorage.setItem(
    SUPABASE_CFG_KEY,
    JSON.stringify({ url: url.trim(), anonKey: anonKey.trim() })
  );
}
