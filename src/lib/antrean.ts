// Antrean catatan jualan saat offline. Yang disimpan adalah TAMBAHAN porsi per menu (bukan total),
// lalu saat internet kembali tambahan itu dijumlahkan ke catatan terbaru di server. Dengan begitu
// catatan dari HP lain di tanggal yang sama tidak tertimpa, dan mengirim ulang tidak membuat data ganda
// (antrean dihapus begitu berhasil).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Menu } from "@/lib/menu";

type MenuRingkas = Pick<Menu, "id" | "nama" | "harga" | "modal">;
export type CatatanTertunda = { tgl: string; tambah: Record<string, number>; menu: MenuRingkas[]; waktu: number };

const LS = "ws_antre_jualan";
const LS_MENU = "ws_menu_cache";

function baca<T>(k: string, def: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : def;
  } catch {
    return def;
  }
}
function tulis(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}

export const daftarTertunda = (): CatatanTertunda[] => baca<CatatanTertunda[]>(LS, []).filter((x) => x && x.tgl && x.tambah);

/** Gabungkan dua catatan tambahan untuk tanggal yang sama (pure, untuk diuji) */
export function gabungTambah(lama: CatatanTertunda | undefined, tgl: string, tambah: Record<string, number>, menu: MenuRingkas[]): CatatanTertunda {
  const t: Record<string, number> = { ...(lama?.tambah ?? {}) };
  for (const [k, v] of Object.entries(tambah)) if (v) t[k] = (t[k] ?? 0) + v;
  const peta = new Map((lama?.menu ?? []).map((m) => [m.id, m]));
  for (const m of menu) peta.set(m.id, { id: m.id, nama: m.nama, harga: m.harga, modal: m.modal });
  return { tgl, tambah: t, menu: [...peta.values()], waktu: Date.now() };
}

export function tambahTertunda(tgl: string, tambah: Record<string, number>, menu: MenuRingkas[]) {
  const semua = daftarTertunda();
  const baru = gabungTambah(semua.find((x) => x.tgl === tgl), tgl, tambah, menu);
  tulis(LS, [...semua.filter((x) => x.tgl !== tgl), baru]);
}

export const hapusTertunda = (tgl: string) => tulis(LS, daftarTertunda().filter((x) => x.tgl !== tgl));
export const tertundaUntuk = (tgl: string) => daftarTertunda().find((x) => x.tgl === tgl) ?? null;

export const simpanMenuCache = (m: Menu[]) => tulis(LS_MENU, m);
export const bacaMenuCache = (): Menu[] | null => baca<Menu[] | null>(LS_MENU, null);

/** Galat karena sinyal (bukan karena data ditolak)? Hanya ini yang boleh masuk antrean. */
export function galatJaringan(e: unknown) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  const m = String((e as { message?: unknown })?.message ?? e ?? "").toLowerCase();
  return /fetch|network|timeout|failed to|load failed|connection/.test(m);
}

/** Baris penjualan untuk satu tanggal dari jumlah total per menu */
export const barisJualan = (tgl: string, qty: Record<string, number>, menu: MenuRingkas[]) =>
  menu.filter((m) => (qty[m.id] ?? 0) > 0).map((m) => ({ menu_id: m.id, nama_menu: m.nama, tanggal: tgl, jumlah: qty[m.id], harga: m.harga, modal: m.modal }));

/** Jumlah terjual per menu di satu tanggal, dari server */
export async function muatHari(sb: SupabaseClient, tgl: string) {
  const { data, error } = await sb.from("penjualan").select("menu_id,jumlah").eq("tanggal", tgl);
  if (error) throw error;
  const q: Record<string, number> = {};
  (data ?? []).forEach((r: { menu_id: string | null; jumlah: number }) => {
    if (r.menu_id) q[r.menu_id] = (q[r.menu_id] ?? 0) + r.jumlah;
  });
  return q;
}

/**
 * Simpan total jualan satu tanggal untuk menu-menu ini. Catatan baru disimpan dulu, baru yang lama
 * dihapus: kalau gagal di tengah, data hari itu tidak hilang.
 */
export async function kirimHari(sb: SupabaseClient, tgl: string, qty: Record<string, number>, menu: MenuRingkas[]) {
  const id = menu.map((m) => m.id);
  const { data: lama, error: eLama } = await sb.from("penjualan").select("id").eq("tanggal", tgl).in("menu_id", id);
  if (eLama) throw eLama;
  const rows = barisJualan(tgl, qty, menu);
  if (rows.length) {
    const { error } = await sb.from("penjualan").insert(rows);
    if (error) throw error;
  }
  const idLama = (lama ?? []).map((x: { id: string }) => x.id);
  if (idLama.length) {
    const { error } = await sb.from("penjualan").delete().in("id", idLama);
    if (error) throw error;
  }
}

let berjalan: Promise<number> | null = null;
/** Kirim semua catatan tertunda. Mengembalikan jumlah tanggal yang berhasil terkirim. */
export function sinkronAntrean(sb: SupabaseClient): Promise<number> {
  berjalan ??= (async () => {
    let n = 0;
    for (const c of daftarTertunda()) {
      const dasar = await muatHari(sb, c.tgl);
      const total: Record<string, number> = { ...dasar };
      for (const [k, v] of Object.entries(c.tambah)) total[k] = Math.max(0, (total[k] ?? 0) + v);
      await kirimHari(sb, c.tgl, total, c.menu);
      hapusTertunda(c.tgl);
      n++;
    }
    return n;
  })().finally(() => {
    berjalan = null;
  });
  return berjalan;
}
