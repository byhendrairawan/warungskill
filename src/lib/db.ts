// Klien Supabase yang dimuat belakangan: kode Supabase (±70 KB) baru diunduh saat benar-benar
// dibutuhkan, jadi pengunjung yang belum masuk membuka app jauh lebih cepat.
import type { SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

let klien: SupabaseClient | undefined;
let janji: Promise<SupabaseClient> | undefined;
const pendengar = new Set<(sb: SupabaseClient) => void>();

export function db(): Promise<SupabaseClient> {
  if (klien) return Promise.resolve(klien);
  janji ??= import("@supabase/ssr")
    .then(({ createBrowserClient }) => {
      klien = createBrowserClient(URL, KEY);
      pendengar.forEach((f) => f(klien!));
      pendengar.clear();
      return klien;
    })
    .catch((e) => {
      janji = undefined; // izinkan coba lagi (mis. sinyal sempat putus)
      throw e;
    });
  return janji;
}

/** Jalankan f begitu klien tersedia (langsung bila sudah). Mengembalikan fungsi pembatal. */
export function saatSiap(f: (sb: SupabaseClient) => void): () => void {
  if (klien) {
    f(klien);
    return () => {};
  }
  pendengar.add(f);
  return () => pendengar.delete(f);
}

/** Ada cookie sesi Supabase? Bila tidak, pengunjung pasti belum masuk dan Supabase tak perlu dimuat. */
export function adaSesi() {
  return typeof document !== "undefined" && /(^|; )sb-[^=]+-auth-token/.test(document.cookie);
}
