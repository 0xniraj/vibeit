import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

function isPlaceholder(value) {
  return (
    !value ||
    value.includes('YOUR_PROJECT_REF') ||
    value.includes('YOUR_SUPABASE_')
  );
}

function isServiceRoleJwt(key) {
  const parts = key.split('.');
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded));
    return payload?.role === 'service_role';
  } catch {
    return false;
  }
}

function isSecretKey(key) {
  return key.startsWith('sb_secret_') || isServiceRoleJwt(key);
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

let supabase = null;
let isSupabaseConfigured = false;
let supabaseConfigError = null;

if (!isPlaceholder(rawUrl) && !isPlaceholder(rawKey)) {
  if (isSecretKey(rawKey)) {
    supabaseConfigError =
      'Refusing to initialize Supabase with a secret/service_role key. Use the anon or publishable key in .env.local.';
    console.error(`[Vibeit] ${supabaseConfigError}`);
  } else if (isValidHttpUrl(rawUrl)) {
    supabase = createClient(rawUrl, rawKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
    isSupabaseConfigured = true;
  } else {
    supabaseConfigError = 'VITE_SUPABASE_URL must start with https:// or http://.';
  }
}

export { supabase, isSupabaseConfigured, supabaseConfigError };
