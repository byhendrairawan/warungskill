// Antrean catatan jualan saat offline. Yang disimpan adalah TAMBAHAN porsi per menu (bukan total),
// lalu saat internet kembali tambahan itu dijumlahkan ke catatan terbaru di server. Dengan begitu
// catatan dari HP lain di tanggal yang sama tidak tertimpa, dan mengirim ulang tidak membuat data ganda
// (antrean dihapus begitu berhasil).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Menu } from "@/lib/menu";

type MenuRingkas = Pick<Menu, "id" | "nama" | "harga" | "modal">;
export type CatatanTertunda = { tgl: string; tambah: Record<string, number>; menu: MenuRingkas[]; waktu: number; uid?: string };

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
/** Catatan milik akun ini? (catatan lama tanpa uid dianggap milik siapa pun yang sedang masuk) */
const milik = (x: CatatanTertunda, uid?: string) => !x.uid || !uid || x.uid === uid;
const sama = (x: CatatanTertunda, tgl: string, uid?: string) => x.tgl === tgl && (x.uid ?? "") === (uid ?? "");

/** Gabungkan dua catatan tambahan untuk tanggal yang sama (pure, untuk diuji) */
export function gabungTambah(lama: CatatanTertunda | undefined, tgl: string, tambah: Record<string, number>, menu: MenuRingkas[], uid?: string): CatatanTertunda {
  const t: Record<string, number> = { ...(lama?.tambah ?? {}) };
  for (const [k, v] of Object.entries(tambah)) if (v) t[k] = (t[k] ?? 0) + v;
  const peta = new Map((lama?.menu ?? []).map((m) => [m.id, m]));
  for (const m of menu) peta.set(m.id, { id: m.id, nama: m.nama, harga: m.harga, modal: m.modal });
  return { tgl, tambah: t, menu: [...peta.values()], waktu: Date.now(), ...(uid ? { uid } : {}) };
}

export function tambahTertunda(tgl: string, tambah: Record<string, number>, menu: MenuRingkas[], uid?: string) {
  const semua = daftarTertunda();
  const baru = gabungTambah(semua.find((x) => sama(x, tgl, uid)), tgl, tambah, menu, uid);
  tulis(LS, [...semua.filter((x) => !sama(x, tgl, uid)), baru]);
}

const hapusCatatan = (c: CatatanTertunda) => tulis(LS, daftarTertunda().filter((x) => !sama(x, c.tgl, c.uid)));
/** Gabungan catatan tertunda akun ini untuk satu tanggal (untuk ditampilkan) */
export function tertundaUntuk(tgl: string, uid?: string): CatatanTertunda | null {
  const ada = daftarTertunda().filter((x) => x.tgl === tgl && milik(x, uid));
  if (!ada.length) return null;
  return ada.reduce<CatatanTertunda | undefined>((acc, x) => gabungTambah(acc, tgl, x.tambah, x.menu, uid), undefined) ?? null;
}
export const adaTertunda = (uid?: string) => daftarTertunda().some((x) => milik(x, uid));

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

// Semua penulisan catatan jualan dari HP ini dijalankan satu per satu. Tanpa ini, dua transaksi kasir
// yang diketuk cepat bisa sama-sama membaca catatan lama lalu sama-sama menulis: porsinya terhitung dobel.
let kunci: Promise<unknown> = Promise.resolve();
export function antriJualan<T>(f: () => Promise<T>): Promise<T> {
  const jalan = kunci.then(f, f);
  kunci = jalan.catch(() => {});
  return jalan;
}

/** Tambahkan porsi ke catatan satu tanggal, dihitung dari data server TERBARU. Mengembalikan total baru. */
export function tambahHari(sb: SupabaseClient, tgl: string, tambah: Record<string, number>, menu: MenuRingkas[]) {
  return antriJualan(async () => {
    const total: Record<string, number> = { ...(await muatHari(sb, tgl)) };
    for (const [k, v] of Object.entries(tambah)) total[k] = Math.max(0, (total[k] ?? 0) + v);
    await tulisHari(sb, tgl, total, menu);
    return total;
  });
}

/** Simpan total jualan satu tanggal (menimpa), lewat antrean supaya tidak bertabrakan dengan transaksi lain. */
export const kirimHari = (sb: SupabaseClient, tgl: string, qty: Record<string, number>, menu: MenuRingkas[]) => antriJualan(() => tulisHari(sb, tgl, qty, menu));

/**
 * Simpan total jualan satu tanggal untuk menu-menu ini. Catatan baru disimpan dulu, baru yang lama
 * dihapus: kalau gagal di tengah, data hari itu tidak hilang.
 */
async function tulisHari(sb: SupabaseClient, tgl: string, qty: Record<string, number>, menu: MenuRingkas[]) {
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
/**
 * Kirim semua catatan tertunda milik akun yang sedang masuk. Mengembalikan jumlah tanggal yang terkirim.
 * Satu catatan yang ditolak server tidak menahan catatan lain; galat pertama dilempar setelah semuanya dicoba.
 */
export function sinkronAntrean(sb: SupabaseClient): Promise<number> {
  berjalan ??= (async () => {
    const uid = (await sb.auth.getSession()).data.session?.user.id;
    if (!uid) return 0;
    let n = 0;
    let galat: unknown = null;
    for (const c of daftarTertunda().filter((x) => milik(x, uid))) {
      try {
        await tambahHari(sb, c.tgl, c.tambah, c.menu);
        hapusCatatan(c);
        n++;
      } catch (e) {
        if (galatJaringan(e)) throw e; // sinyal putus lagi: sisanya dicoba nanti
        galat ??= e;
      }
    }
    if (n && typeof window !== "undefined") window.dispatchEvent(new Event("ws:jualan-terkirim"));
    if (galat) throw galat;
    return n;
  })().finally(() => {
    berjalan = null;
  });
  return berjalan;
}
