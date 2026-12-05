// Dipakai di komponen server saja: menyiapkan data resep seperlunya untuk dikirim ke browser.
import { RESEP, RESEP_MAP } from "./resep";
import type { Resep, ResepKartu } from "./kategori";

export function kartu(r: Resep): ResepKartu {
  const { slug, nama, kategori, emoji, asal, nonHalal, sumber, kesulitan, durasiMenit, hasil, satuan, hargaJual, gasPerMasak, bahan, kemasan, alat } = r;
  return { slug, nama, kategori, emoji, asal, nonHalal, sumber, kesulitan, durasiMenit, hasil, satuan, hargaJual, gasPerMasak, bahan, kemasan, alat };
}

/** Semua resep dalam bentuk ringkas (tanpa deskripsi, langkah, tips) */
export const DAFTAR_KARTU: ResepKartu[] = RESEP.map(kartu);

export const cariResep = (slug: string | undefined | null): Resep | undefined =>
  slug && Object.hasOwn(RESEP_MAP, slug) ? RESEP_MAP[slug] : undefined;

export const SEMUA_SLUG = RESEP.map((r) => r.slug);
