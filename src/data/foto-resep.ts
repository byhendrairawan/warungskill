import { FOTO_KHUSUS } from "./foto-khusus";

// Daftar resep yang sudah punya foto di /public/resep/<slug>.webp
export const FOTO_RESEP = new Set<string>([
  "banana-roll-cokelat",
  "bolu-kukus-mekar",
  "cilok-bumbu-kacang",
  "cireng-isi-ayam-pedas",
  "cookies-choco-chip",
  "dadar-gulung-unti",
  "donat-kentang-mini",
  "klepon-gula-merah",
  "kue-cubit-lumer",
  "makaroni-pedas-daun-jeruk",
  "martabak-telur-mini",
  "nasi-ayam-geprek",
  "nasi-bakar-ayam-kemangi",
  "pisang-goreng-lumer",
  "puding-cokelat-vla",
  "rice-bowl-ayam-teriyaki",
  "risol-mayo-sosis",
  "sempol-ayam",
  "tahu-crispy-cabe-garam",
  "tahu-walik-crispy",
  "puding-blueberry",
  "puding-cheese",
  "puding-choco-hazelnut",
  "puding-honey-lemon",
  "puding-jeruk",
  "puding-klepon",
  "puding-leci",
  "puding-nanas",
  "puding-oreo",
  "puding-red-velvet",
  "puding-regal",
  "puding-sirsak",
  "silky-puding-mangga"
]);

export function fotoResep(slug: string) {
  const berkas = FOTO_KHUSUS[slug] ?? (FOTO_RESEP.has(slug) ? slug : null);
  return berkas && `/resep/${berkas}.webp`;
}
