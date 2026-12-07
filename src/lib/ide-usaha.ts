// Ide usaha dari modal: pilih resep yang modal mulainya (belanja bahan + alat yang belum punya) muat di modal pengguna.
import type { ResepKartu } from "@/data/kategori";
import { ALAT_MAP } from "@/data/bahan";
import { hitungResep, type HargaOverride } from "@/lib/hitung";

export type IdeUsaha = {
  r: ResepKartu;
  modalMulai: number; // belanja bahan 1x masak + alat yang belum punya
  belanja: number;
  alatBeli: { nama: string; harga: number }[];
  untungSekaliMasak: number;
  untungHarian: number; // bila masak `masakPerHari` kali
  untungBulanan: number;
  balikModalHari: number; // hari jualan sampai modal kembali
  margin: number;
};

/** Resep bahan dasar (untuk dipakai memasak menu lain), tidak cocok jadi ide jualan utama */
const BAHAN_DASAR = /^(kaldu|bumbu dasar|base)\b/i;

export type OpsiIde = { modal: number; punyaAlat: Set<string>; masakPerHari?: number; hariJualan?: number; tanpaNonHalal?: boolean };

export function ideDariModal(resep: ResepKartu[], o: OpsiIde, ov?: HargaOverride, maks = 12): IdeUsaha[] {
  const masak = Math.max(1, o.masakPerHari ?? 1);
  const hari = Math.max(1, o.hariJualan ?? 26);
  const hasil: IdeUsaha[] = [];
  for (const r of resep) {
    if (o.tanpaNonHalal && r.nonHalal) continue;
    if (BAHAN_DASAR.test(r.nama)) continue; // kaldu & bumbu dasar: bahan masakan, bukan menu jualan
    const h = hitungResep(r, ov);
    if (h.untungPerPorsi <= 0) continue;
    const alatBeli = r.alat.filter((k) => !o.punyaAlat.has(k)).map((k) => ALAT_MAP[k]).filter(Boolean).map((a) => ({ nama: a.nama, harga: a.harga }));
    const modalMulai = h.totalBelanja + alatBeli.reduce((s, a) => s + a.harga, 0);
    if (modalMulai > o.modal) continue;
    const untungSekaliMasak = h.untungPerPorsi * r.hasil;
    const untungHarian = untungSekaliMasak * masak;
    hasil.push({
      r, modalMulai, belanja: h.totalBelanja, alatBeli, untungSekaliMasak, untungHarian,
      untungBulanan: untungHarian * hari,
      balikModalHari: Math.max(1, Math.ceil(modalMulai / untungHarian)),
      margin: h.marginPersen,
    });
  }
  // Paling cepat balik modal & paling untung per hari; resep mudah diutamakan bila seri
  return hasil
    .sort((a, b) => a.balikModalHari - b.balikModalHari || b.untungHarian - a.untungHarian || (a.r.kesulitan === "Mudah" ? -1 : 1))
    .slice(0, maks);
}
