// Resep mirip: jenis masakan sama dan paling banyak bahan utamanya yang sama. Dihitung saat build, bukan di HP.
import type { Resep, ResepKartu } from "@/data/kategori";
import { DAFTAR_KARTU } from "@/data/katalog";
import { ilustrasiResep } from "@/lib/ilustrasi";

export function resepMirip(r: Resep, maks = 4): ResepKartu[] {
  const jenis = ilustrasiResep(r);
  const bahan = new Set(r.bahan.map(([k]) => k));
  return DAFTAR_KARTU.filter((x) => x.slug !== r.slug && x.kategori === r.kategori && !!x.nonHalal === !!r.nonHalal)
    .map((x) => {
      const sama = x.bahan.filter(([k]) => bahan.has(k)).length;
      return { x, skor: sama / Math.max(bahan.size, x.bahan.length) + (ilustrasiResep(x) === jenis ? 1 : 0) };
    })
    .sort((a, b) => b.skor - a.skor || a.x.nama.localeCompare(b.x.nama))
    .slice(0, maks)
    .map(({ x }) => x);
}
