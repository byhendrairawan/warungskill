import type { Langkah, Resep } from "./resep";

/** Penulisan resep ringkas: langkah ditulis sebagai teks, akhiri dengan " @15" untuk durasi 15 menit. */
export type ResepRingkas = Omit<Resep, "langkah"> & { langkah: string[] };

export function langkah(teks: string): Langkah {
  const m = teks.match(/ @(\d+)$/);
  return m ? { t: teks.slice(0, m.index), menit: Number(m[1]) } : { t: teks };
}

export const buat = (daftar: ResepRingkas[]): Resep[] => daftar.map((r) => ({ ...r, langkah: r.langkah.map(langkah) }));
