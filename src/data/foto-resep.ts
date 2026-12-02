// Daftar resep yang sudah punya foto di /public/resep/<slug>.webp
export const FOTO_RESEP = new Set<string>([]);
export const fotoResep = (slug: string) => (FOTO_RESEP.has(slug) ? `/resep/${slug}.webp` : null);
