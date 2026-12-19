"use client";
/**
 * Riwayat halaman di dalam app (sesi ini saja), supaya tombol Kembali di judul halaman
 * membawa pengguna ke halaman asalnya, bukan selalu ke halaman induk.
 * Contoh: Beranda → resep → Kembali = Beranda (dulu: daftar Resep).
 * Bila halaman dibuka langsung (tautan WA, muat ulang tanpa riwayat), Kembali tetap ke halaman induk.
 */
const KUNCI = "ws-riwayat";
const MAKS = 30;

function baca(): string[] {
  try {
    const x = JSON.parse(sessionStorage.getItem(KUNCI) ?? "[]");
    return Array.isArray(x) ? x.filter((s) => typeof s === "string") : [];
  } catch {
    return [];
  }
}

function tulis(t: string[]) {
  try {
    sessionStorage.setItem(KUNCI, JSON.stringify(t.slice(-MAKS)));
  } catch {
    /* mode privat: abaikan */
  }
}

/** Catat halaman yang baru dibuka. Kembali ke halaman sebelumnya = buang yang teratas. */
export function catatHalaman(path: string) {
  const t = baca();
  if (t[t.length - 1] === path) return;
  if (t[t.length - 2] === path) t.pop();
  else t.push(path);
  tulis(t);
}

/** Ada halaman app sebelumnya di riwayat browser yang aman untuk dituju dengan history.back() */
export function adaHalamanSebelumnya() {
  return baca().length > 1;
}
