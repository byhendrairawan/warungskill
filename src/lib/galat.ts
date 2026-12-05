import { laporGalat } from "@/lib/lapor";

/**
 * Ubah pesan error teknis (Supabase/jaringan) jadi kalimat yang dimengerti pengguna.
 * Error yang tidak terduga (bukan masalah sinyal/sesi) otomatis dilaporkan ke log server,
 * dan kodenya ditampilkan supaya mudah dicari saat diperbaiki.
 */
export function pesanGalat(e: unknown, awalan = "Gagal menyimpan"): string {
  const m = (e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e ?? "")).toLowerCase();
  const kode = e && typeof e === "object" && "code" in e ? String((e as { code: unknown }).code) : "";
  if (typeof navigator !== "undefined" && navigator.onLine === false) return `${awalan}: kamu sedang offline. Coba lagi saat internet tersambung.`;
  if (/fetch|network|timeout|failed to/.test(m)) return `${awalan}: koneksi internet bermasalah. Coba lagi.`;
  if (kode === "23505" || /duplicate/.test(m)) return `${awalan}: data yang sama sudah ada.`;
  if (/jwt|not authorized|refresh token/.test(m)) return `${awalan}: sesi masuk habis. Silakan masuk lagi.`;
  if (kode === "42501" || /permission|row-level/.test(m)) {
    // Ditolak aturan keamanan database: bisa sesi habis, bisa juga bug. Laporkan supaya kelihatan.
    laporGalat(e, `ditolak:${awalan}`);
    return `${awalan}: sesi masuk habis. Silakan masuk lagi.`;
  }
  if (/too large|payload/.test(m)) return `${awalan}: berkas terlalu besar.`;
  if (kode === "23514" || /check constraint/.test(m)) {
    laporGalat(e, `cek-data:${awalan}`);
    return `${awalan}: ada isian yang terlalu panjang atau tidak sesuai. Periksa lagi isiannya.`;
  }
  const lap = laporGalat(e, `galat:${awalan}`);
  return `${awalan}. Coba lagi sebentar lagi.${lap ? ` (kode: ${lap})` : ""}`;
}
