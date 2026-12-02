import { createBrowserClient } from "@supabase/ssr";
import { createClient as createPlain, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

let browser: SupabaseClient | undefined;
export function supabase() {
  if (!browser) browser = createBrowserClient(URL, KEY);
  return browser;
}

/** Klien tanpa sesi, untuk halaman publik di server */
export function supabasePublik() {
  return createPlain(URL, KEY, { auth: { persistSession: false } });
}
