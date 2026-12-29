// Tipe data materi kelas (e-course): file di Google Drive WarungSkill, video YouTube, dan panduan tertulis di app.

export type JenisMateri = "pdf" | "video" | "audio" | "gambar" | "dokumen" | "zip" | "panduan";

/** Satu materi. `id` = ID file Google Drive (dibagikan "siapa saja yang punya link"), ID video YouTube, atau kunci panduan tertulis. `mb` 0 = ukuran tidak ditampilkan. */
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
  pdf: "PDF", video: "Video", audio: "Audio", gambar: "Gambar", dokumen: "Dokumen", zip: "File ZIP", panduan: "Panduan",
};

/** ID video YouTube selalu 11 karakter, ID file Google Drive jauh lebih panjang. */
export const dariYoutube = (id: string) => /^[\w-]{11}$/.test(id);

/** Alamat pemutar yang bisa disematkan di iframe. Baru dimuat setelah ditekan, jadi video YouTube langsung diputar. */
export const urlPratinjau = (id: string) =>
  dariYoutube(id) ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0` : `https://drive.google.com/file/d/${id}/preview`;
export const urlBuka = (id: string) => (dariYoutube(id) ? `https://www.youtube.com/watch?v=${id}` : `https://drive.google.com/file/d/${id}/view`);
export const urlUnduh = (id: string) => `https://drive.google.com/uc?export=download&id=${id}`;
/** Gambar kecil dari Drive atau YouTube, untuk kartu dan galeri */
export const urlGambar = (id: string, lebar = 800) =>
  dariYoutube(id) ? `https://i.ytimg.com/vi/${id}/${lebar > 320 ? "hqdefault" : "mqdefault"}.jpg` : `https://drive.google.com/thumbnail?id=${id}&sz=w${lebar}`;

export function hitungJenis(k: Kelas) {
  const n: Partial<Record<JenisMateri, number>> = {};
  for (const b of k.bagian) for (const m of b.isi) n[m.jenis] = (n[m.jenis] ?? 0) + 1;
  return n;
}

/** "16 video · 3 panduan" untuk kartu dan kepala kelas */
export function ringkasJenis(k: Kelas) {
  const n = hitungJenis(k);
  return (["video", "panduan", "pdf", "audio", "gambar", "dokumen"] as JenisMateri[]).filter((j) => n[j]).map((j) => `${n[j]} ${LABEL_JENIS[j].toLowerCase()}`).join(" · ");
}
