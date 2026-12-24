// Pencatatan jualan & antrean saat offline.
// Tiap transaksi punya id yang dibuat di HP. Server (fungsi catat_transaksi, supabase/migrasi-transaksi.sql)
// mengabaikan id yang sudah pernah masuk, jadi mengirim ulang karena sinyal putus tidak membuat porsi dobel.
// Yang diantrekan adalah TAMBAHAN porsi, bukan total, sehingga catatan dari HP lain tidak tertimpa.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Menu } from "@/lib/menu";
import type { ItemTransaksi, Transaksi } from "@/lib/transaksi";

type MenuRingkas = Pick<Menu, "id" | "nama" | "harga" | "modal">;
/** Transaksi yang belum terkirim ke server */
export type CatatanTertunda = Pick<Transaksi, "id" | "tanggal" | "waktu" | "items" | "metode" | "diterima"> & { uid?: string };

const LS = "ws_antre_transaksi";
const LS_LAMA = "ws_antre_jualan"; // format sebelum Des 2026: satu catatan gabungan per tanggal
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
    return true;
  } catch {
    return false;
  }
}

export const idBaru = (): string =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));

type CatatanLama = { tgl: string; tambah: Record<string, number>; menu: MenuRingkas[]; waktu: number; uid?: string };
/** Catatan offline dari versi app sebelumnya, diubah ke bentuk transaksi (pure, untuk diuji) */
export function dariCatatanLama(x: CatatanLama, id: string): CatatanTertunda {
  const items = Object.entries(x.tambah).flatMap(([k, n]) => {
    const m = x.menu?.find((y) => y.id === k);
    return m && n > 0 ? [{ menu_id: k, nama: m.nama, jumlah: n, harga: Number(m.harga), modal: Number(m.modal) }] : [];
  });
  return { id, tanggal: x.tgl, waktu: new Date(x.waktu || Date.now()).toISOString(), items, metode: "tunai", diterima: null, ...(x.uid ? { uid: x.uid } : {}) };
}

export function daftarTertunda(): CatatanTertunda[] {
  const kini = baca<CatatanTertunda[]>(LS, []).filter((x) => x && x.id && Array.isArray(x.items));
  const lama = baca<CatatanLama[]>(LS_LAMA, []).filter((x) => x && x.tgl && x.tambah);
  if (!lama.length) return kini;
  // Pindahkan sekali saja, dengan id tetap: antrean lama baru dihapus setelah yang baru tersimpan
  const semua = [...lama.map((x) => dariCatatanLama(x, idBaru())).filter((x) => x.items.length), ...kini];
  if (tulis(LS, semua))
    try {
      localStorage.removeItem(LS_LAMA);
    } catch {}
  return semua;
}
/** Catatan milik akun ini? (catatan lama tanpa uid dianggap milik siapa pun yang sedang masuk) */
const milik = (x: CatatanTertunda, uid?: string) => !x.uid || !uid || x.uid === uid;

/** Simpan di HP. false = penyimpanan HP penuh/diblokir, transaksi TIDAK tersimpan. */
export const tambahTertunda = (x: CatatanTertunda) => tulis(LS, [...daftarTertunda().filter((y) => y.id !== x.id), x]);
export const hapusTertunda = (id: string) => tulis(LS, daftarTertunda().filter((x) => x.id !== id));

/** Transaksi tertunda akun ini di satu tanggal */
export const tertundaUntuk = (tgl: string, uid?: string) => daftarTertunda().filter((x) => x.tanggal === tgl && milik(x, uid));
/** Porsi per menu dari beberapa transaksi */
export function porsiPerMenu(d: { items: ItemTransaksi[] }[]) {
  const q: Record<string, number> = {};
  for (const x of d) for (const i of x.items) if (i.menu_id) q[i.menu_id] = (q[i.menu_id] ?? 0) + i.jumlah;
  return q;
}
export const adaTertunda = (uid?: string) => daftarTertunda().some((x) => milik(x, uid));

// Disimpan bersama id akun, supaya menu akun lain di HP yang sama tidak ikut tampil
export const simpanMenuCache = (m: Menu[], uid: string) => tulis(LS_MENU, { uid, menu: m });
export function bacaMenuCache(uid: string): Menu[] | null {
  const v = baca<{ uid?: string; menu?: Menu[] } | null>(LS_MENU, null);
  return v?.uid === uid && Array.isArray(v.menu) ? v.menu : null;
}

/** Galat karena sinyal (bukan karena data ditolak)? Hanya ini yang boleh masuk antrean. */
export function galatJaringan(e: unknown) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  const m = String((e as { message?: unknown })?.message ?? e ?? "").toLowerCase();
  return /fetch|network|timeout|failed to|load failed|connection/.test(m);
}

/** Baris penjualan untuk satu tanggal dari jumlah total per menu */
export const barisJualan = (tgl: string, qty: Record<string, number>, menu: MenuRingkas[]) =>
  menu.filter((m) => (qty[m.id] ?? 0) > 0).map((m) => ({ menu_id: m.id, nama_menu: m.nama, tanggal: tgl, jumlah: qty[m.id], harga: m.harga, modal: m.modal }));

export type CatatanHari = { qty: Record<string, number>; omzet: number; modal: number; porsi: number };
export const HARI_KOSONG: CatatanHari = { qty: {}, omzet: 0, modal: 0, porsi: 0 };
/** Tambahkan item transaksi ke ringkasan hari (pure) */
export function gabungHari(h: CatatanHari, items: { menu_id: string | null; jumlah: number; harga: number; modal: number }[]): CatatanHari {
  const r = { ...h, qty: { ...h.qty } };
  for (const i of items) {
    if (i.menu_id) r.qty[i.menu_id] = (r.qty[i.menu_id] ?? 0) + i.jumlah;
    r.omzet += i.jumlah * Number(i.harga);
    r.modal += i.jumlah * Number(i.modal);
    r.porsi += i.jumlah;
  }
  return r;
}
/** Catatan satu tanggal dari server, dengan harga & modal saat terjual (termasuk menu yang sudah dihapus) */
export async function muatHari(sb: SupabaseClient, tgl: string): Promise<CatatanHari> {
  const { data, error } = await sb.from("penjualan").select("menu_id,jumlah,harga,modal").eq("tanggal", tgl);
  if (error) throw error;
  return gabungHari(HARI_KOSONG, (data ?? []) as { menu_id: string | null; jumlah: number; harga: number; modal: number }[]);
}

// Semua penulisan catatan jualan dari HP ini dijalankan satu per satu, supaya urutannya pasti.
let kunci: Promise<unknown> = Promise.resolve();
export function antriJualan<T>(f: () => Promise<T>): Promise<T> {
  const jalan = kunci.then(f, f);
  kunci = jalan.catch(() => {});
  return jalan;
}

/** Fungsi database belum dipasang (migrasi-transaksi.sql belum dijalankan)? */
export const fungsiBelumAda = (e: unknown) => ["PGRST202", "42883"].includes(String((e as { code?: unknown } | null)?.code ?? ""));

/**
 * Catat satu transaksi. Aman dipanggil ulang dengan id yang sama.
 * Bila fungsi database belum dipasang, porsinya disimpan langsung dengan id baris yang diturunkan dari id
 * transaksi: kiriman ulang ditolak database (23505) dan berarti sudah tersimpan.
 */
export function kirimTransaksi(sb: SupabaseClient, x: Omit<CatatanTertunda, "uid">) {
  return antriJualan(async () => {
    const { error } = await sb.rpc("catat_transaksi", { p_id: x.id, p_tanggal: x.tanggal, p_items: x.items, p_metode: x.metode, p_diterima: x.diterima, p_waktu: x.waktu });
    if (!error) return;
    if (!fungsiBelumAda(error)) throw error;
    const baris = barisTransaksi(x);
    let { error: e } = await sb.from("penjualan").insert(baris);
    if (e && /menu tidak valid/i.test(e.message)) {
      // Menunya sudah dihapus sejak dicatat offline. Jualannya tetap terjadi: simpan tanpa kaitan menu,
      // kalau tidak catatan ini tertahan di antrean selamanya.
      const { data: ada, error: g } = await sb.from("menu").select("id").in("id", baris.flatMap((b) => b.menu_id ?? []));
      if (g) throw g;
      const punya = new Set((ada ?? []).map((m: { id: string }) => m.id));
      ({ error: e } = await sb.from("penjualan").insert(baris.map((b) => (b.menu_id && !punya.has(b.menu_id) ? { ...b, menu_id: null } : b))));
    }
    if (e && e.code !== "23505") throw e;
  });
}

/**
 * Catat transaksi yang pasangannya di tabel lain sudah tersimpan (pesanan selesai, kasbon). Bila sinyal putus,
 * jualannya masuk antrean HP dan dikirim otomatis nanti. Hanya melempar galat bila ditolak server atau HP penuh.
 */
export async function kirimAtauAntre(sb: SupabaseClient, x: CatatanTertunda): Promise<"terkirim" | "antre"> {
  try {
    await kirimTransaksi(sb, x);
    return "terkirim";
  } catch (e) {
    if (!galatJaringan(e) || !tambahTertunda(x)) throw e;
    if (typeof window !== "undefined" && navigator.onLine) window.dispatchEvent(new Event("ws:sinkron-jualan"));
    return "antre";
  }
}

/** Baris penjualan dari satu transaksi, dengan id tetap (pure, untuk diuji) */
export const barisTransaksi = (x: Pick<CatatanTertunda, "id" | "tanggal" | "items">) =>
  x.items
    .filter((i) => i.jumlah > 0)
    .map((i, n) => ({ id: x.id.slice(0, -4) + ((parseInt(x.id.slice(-4), 16) + n) % 65536).toString(16).padStart(4, "0"), menu_id: i.menu_id, nama_menu: i.nama.slice(0, 80), tanggal: x.tanggal, jumlah: i.jumlah, harga: i.harga, modal: i.modal }));

/** Menu yang angkanya diubah di rekap. Yang tidak disentuh tidak dikirim, supaya jualan dari HP lain tidak tertimpa. */
export const menuBerubah = <T extends { id: string }>(menu: T[], qty: Record<string, number>, server: Record<string, number>) => menu.filter((m) => (qty[m.id] ?? 0) !== (server[m.id] ?? 0));

/** Rekap harian: samakan total porsi tiap menu di satu tanggal dengan angka yang diketik. */
export const kirimHari = (sb: SupabaseClient, tgl: string, qty: Record<string, number>, menu: MenuRingkas[]) =>
  antriJualan(async () => {
    const { error } = await sb.rpc("simpan_rekap", { p_tanggal: tgl, p_items: menu.map((m) => ({ menu_id: m.id, nama: m.nama, jumlah: qty[m.id] ?? 0, harga: m.harga, modal: m.modal })) });
    if (!error) return;
    if (!fungsiBelumAda(error)) throw error;
    await tulisHari(sb, tgl, qty, menu);
  });

/**
 * Simpan total jualan satu tanggal untuk menu-menu ini. Catatan baru disimpan dulu, baru yang lama
 * dihapus: kalau gagal di tengah, data hari itu tidak hilang. Hanya dipakai bila simpan_rekap belum dipasang.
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
 * Kirim semua catatan tertunda milik akun yang sedang masuk. Mengembalikan jumlah transaksi yang terkirim.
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
        await kirimTransaksi(sb, c);
        hapusTertunda(c.id); // hanya yang ini: transaksi baru yang masuk selama mengirim tetap di antrean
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
