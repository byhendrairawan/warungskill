// Kode aktivasi yang disimpan di browser pembeli, supaya aksesnya bisa diambil lagi setelah halaman tertutup.
// Terpisah dari lib/aktivasi.ts karena file itu memakai node:crypto (khusus server).

/** Sama dengan MASA_KODE_MS di server */
export const MASA_BUKTI_MS = 7 * 24 * 3600 * 1000;

export function bacaBuktiTersimpan(teks: string | null, sekarang = Date.now()): string | null {
  try {
    const d = JSON.parse(teks ?? "null");
    return typeof d?.k === "string" && typeof d.t === "number" && sekarang - d.t < MASA_BUKTI_MS ? d.k : null;
  } catch {
    return null;
  }
}
