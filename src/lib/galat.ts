/** Ubah pesan error teknis (Supabase/jaringan) jadi kalimat yang dimengerti pengguna. */
export function pesanGalat(e: unknown, awalan = "Gagal menyimpan"): string {
  const m = (e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e ?? "")).toLowerCase();
  const kode = e && typeof e === "object" && "code" in e ? String((e as { code: unknown }).code) : "";
  if (typeof navigator !== "undefined" && navigator.onLine === false) return `${awalan}: kamu sedang offline. Coba lagi saat internet tersambung.`;
  if (/fetch|network|timeout|failed to/.test(m)) return `${awalan}: koneksi internet bermasalah. Coba lagi.`;
  if (kode === "23505" || /duplicate/.test(m)) return `${awalan}: data yang sama sudah ada.`;
  if (kode === "42501" || /jwt|permission|row-level|not authorized/.test(m)) return `${awalan}: sesi masuk habis. Silakan masuk lagi.`;
  if (/too large|payload/.test(m)) return `${awalan}: berkas terlalu besar.`;
  return `${awalan}. Coba lagi sebentar lagi.`;
}
