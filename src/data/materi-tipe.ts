// Tipe data materi kelas (e-course) yang disimpan di Google Drive WarungSkill.

export type JenisMateri = "pdf" | "video" | "audio" | "gambar" | "dokumen" | "zip";

/** Satu file materi. `id` = ID file Google Drive (dibagikan "siapa saja yang punya link"). */
export type Materi = { id: string; judul: string; jenis: JenisMateri; mb: number };

export type Bagian = { judul?: string; isi: Materi[] };

export type KelompokKelas = "kursus" | "resep" | "bisnis";

export type Kelas = { slug: string; judul: string; kelompok: KelompokKelas; ringkas: string; bagian: Bagian[] };

export const KELOMPOK: Record<KelompokKelas, { judul: string; sub: string }> = {
  kursus: { judul: "Kursus bisnis menu", sub: "Video praktik dari dapur, lengkap dengan resep dan tips jualan" },
  resep: { judul: "Ebook resep", sub: "Ratusan resep siap jual. Resepnya juga ada di menu Resep lengkap dengan HPP" },
  bisnis: { judul: "Bisnis & pemasaran", sub: "Ojol, branding, marketing, dan cara membesarkan usaha" },
};

export const LABEL_JENIS: Record<JenisMateri, string> = {
  pdf: "PDF", video: "Video", audio: "Audio", gambar: "Gambar", dokumen: "Dokumen", zip: "File ZIP",
};

/** Alamat pratinjau Google Drive yang bisa disematkan di iframe */
export const urlPratinjau = (id: string) => `https://drive.google.com/file/d/${id}/preview`;
export const urlBuka = (id: string) => `https://drive.google.com/file/d/${id}/view`;
export const urlUnduh = (id: string) => `https://drive.google.com/uc?export=download&id=${id}`;
/** Gambar kecil dari Drive, untuk kartu dan galeri */
export const urlGambar = (id: string, lebar = 800) => `https://drive.google.com/thumbnail?id=${id}&sz=w${lebar}`;

export function hitungJenis(k: Kelas) {
  const n: Partial<Record<JenisMateri, number>> = {};
  for (const b of k.bagian) for (const m of b.isi) n[m.jenis] = (n[m.jenis] ?? 0) + 1;
  return n;
}
