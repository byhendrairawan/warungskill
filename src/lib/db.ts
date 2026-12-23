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

/** Buang cookie sesi di perangkat ini (dipakai saat keluar akun tanpa sinyal) */
export function hapusSesi() {
  if (typeof document === "undefined") return;
  for (const c of document.cookie.split("; ")) {
    const nama = c.split("=")[0];
    if (/^sb-.+-auth-token/.test(nama)) document.cookie = `${nama}=; path=/; max-age=0`;
  }
}

type Hasil<T> = { data: T | null; error: unknown };

/**
 * Jalankan query Supabase dan lempar error bila gagal, supaya kegagalan memuat tidak diam-diam
 * tampil sebagai "data kosong". Pakai dengan .catch() untuk menampilkan pesan ke pengguna.
 */
export async function ambil<T>(q: (sb: SupabaseClient) => PromiseLike<Hasil<T>>): Promise<T | null> {
  const { data, error } = await q(await db());
  if (error) throw error;
  return data;
}

/**
 * Ambil SEMUA baris, halaman demi halaman. Supabase hanya mengirim maksimal 1.000 baris per
 * permintaan, jadi tanpa ini laporan dengan banyak catatan jualan diam-diam terpotong.
 * Query harus punya urutan yang pasti (tambahkan .order("id") sebagai pemecah seri).
 */
export async function ambilSemua<T>(
  q: (sb: SupabaseClient) => { range(dari: number, sampai: number): PromiseLike<Hasil<T[]>> },
  { per = 1000, maks = 50_000 } = {},
): Promise<T[]> {
  const sb = await db();
  const semua: T[] = [];
  for (let dari = 0; dari < maks; dari += per) {
    const { data, error } = await q(sb).range(dari, dari + per - 1);
    if (error) throw error;
    semua.push(...(data ?? []));
    if (!data || data.length < per) break;
  }
  return semua;
}
