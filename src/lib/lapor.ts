// Kirim error dari browser ke server supaya tercatat di log Vercel (Project > Logs, cari "galat-klien").
// Setiap laporan punya kode pendek yang juga ditampilkan ke pengguna; cukup kirim kode itu
// ke pengembang untuk menemukan baris log yang tepat.
import { buatKode, galatBising, type LaporanGalat } from "@/lib/laporan-galat";

const MAKS_PER_SESI = 15;
let terkirim = 0;
const sudah = new Set<string>();

function uraikan(e: unknown): { pesan: string; tumpukan?: string; digest?: string } {
  if (e instanceof Error) return { pesan: `${e.name}: ${e.message}`, tumpukan: e.stack, digest: (e as Error & { digest?: string }).digest };
  if (e && typeof e === "object") {
    const o = e as Record<string, unknown>;
    // Error Supabase/PostgREST: { message, code, details, hint }
    if ("message" in o) return { pesan: [o.code, o.message, o.details, o.hint].filter(Boolean).map(String).join(" | ") };
    try {
      return { pesan: JSON.stringify(e).slice(0, 500) };
    } catch {}
  }
  return { pesan: String(e) };
}

/**
 * Laporkan error ke server. Mengembalikan kode laporan (untuk ditampilkan ke pengguna),
 * atau "" bila tidak dilaporkan (error jaringan biasa, sedang offline, atau batas tercapai).
 */
export function laporGalat(e: unknown, sumber: string): string {
  if (typeof window === "undefined") return "";
  const { pesan, tumpukan, digest } = uraikan(e);
  if (process.env.NODE_ENV !== "production") console.error(`[${sumber}]`, e);
  if (navigator.onLine === false || galatBising(pesan, tumpukan)) return "";
  const kunci = `${sumber}|${pesan}`;
  if (sudah.has(kunci) || terkirim >= MAKS_PER_SESI) return "";
  sudah.add(kunci);
  terkirim++;
  const laporan: LaporanGalat = { kode: buatKode(), pesan, sumber, url: location.pathname, tumpukan, digest };
  try {
    void fetch("/api/galat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(laporan),
      keepalive: true,
    }).catch(() => {});
  } catch {}
  return laporan.kode;
}

/** Laporkan lalu kembalikan kalimat untuk pengguna (dengan kode laporan bila ada). */
export function pesanDanLapor(e: unknown, sumber: string, pesanUntukPengguna: string): string {
  const kode = laporGalat(e, sumber);
  return kode ? `${pesanUntukPengguna} (kode: ${kode})` : pesanUntukPengguna;
}
