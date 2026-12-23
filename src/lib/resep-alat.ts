// Alat bantu resep: ubah jumlah porsi (skala) dan cari resep dari bahan yang ada di rumah.
import type { ResepKartu } from "@/data/kategori";

/** Bahan dapur yang hampir pasti ada di rumah, tidak dihitung saat mencocokkan */
export const BAHAN_DASAR = new Set(["garam", "gula-pasir", "minyak", "merica", "kaldu-bubuk", "air"]);

/** Faktor skala dari hasil asli ke target porsi (minimal 1 porsi) */
export const faktorSkala = (hasilAsli: number, target: number) => (hasilAsli > 0 ? Math.max(1, Math.round(target)) / hasilAsli : 1);

/** Bulatkan takaran supaya enak dibaca: <10 ke 0,5; <100 ke 1; sisanya ke 5 */
export function bulatTakaran(q: number) {
  if (q <= 0) return 0;
  if (q < 10) return Math.max(0.5, Math.round(q * 2) / 2);
  if (q < 100) return Math.round(q);
  return Math.round(q / 5) * 5;
}

export type Cocok = { r: ResepKartu; punya: string[]; kurang: string[]; skor: number };

/**
 * Urutkan resep menurut berapa banyak bahannya sudah dimiliki (bahan dasar diabaikan).
 * Hanya resep yang minimal setengah bahannya ada yang dikembalikan.
 */
export function cariDariBahan(resep: ResepKartu[], punya: Set<string>, maks = 30): Cocok[] {
  if (!punya.size) return [];
  const hasil: Cocok[] = [];
  for (const r of resep) {
    const perlu = r.bahan.map(([k]) => k).filter((k) => !BAHAN_DASAR.has(k));
    if (!perlu.length) continue;
    const ada = perlu.filter((k) => punya.has(k));
    if (!ada.length) continue;
    const kurang = perlu.filter((k) => !punya.has(k));
    const skor = ada.length / perlu.length;
    if (skor < 0.5) continue;
    hasil.push({ r, punya: ada, kurang, skor });
  }
  return hasil.sort((a, b) => b.skor - a.skor || a.kurang.length - b.kurang.length || a.r.nama.localeCompare(b.r.nama)).slice(0, maks);
}

/** Detik tersisa sampai jam selesai (untuk timer masak yang tetap benar walau layar HP sempat mati) */
export const sisaDetik = (selesai: number, kini: number) => Math.max(0, Math.ceil((selesai - kini) / 1000));
