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
  "tahu-walik-crispy"
]);
export const fotoResep = (slug: string) => (FOTO_RESEP.has(slug) ? `/resep/${slug}.webp` : null);
