// Kelas "Tutorial Training Online Bisnis Ayam Geprek": video YouTube dan panduan tertulis.
// Isi panduannya ada di panduan-geprek.ts. Daftar ini digabung ke KELAS di materi.ts.
import type { Kelas, Materi } from "./materi-tipe";

const video = (id: string, judul: string): Materi => ({ id, judul, jenis: "video", mb: 0 });

export const VIDEO_GEPREK: Materi[] = [
  video("CMw5MI_f8-4", "Part 1: Bumbu marinasi dan bumbu mix"),
  video("jMlqEmYkcSE", "Part 2: Membuat ayam crispy"),
  video("RzL2kekt4RU", "Part 3: Membuat sambal geprek original"),
  video("pTXoAH833m0", "Part 4: Bahan untuk varian sambal geprek"),
  video("uz7PJtd2l-A", "Part 5: Geprek sambal original"),
  video("SASeCE2bCfI", "Part 6: Geprek sambal pedas manis"),
  video("jFDL44t4nIg", "Part 7: Geprek sambal tomat"),
  video("HuKHuGYgECw", "Part 8: Geprek sambal terasi"),
  video("4xrExFOv1M4", "Part 9: Geprek sambal bawang merah goreng"),
  video("tX1GvSIreRo", "Part 10: Geprek sambal kacang tanah"),
  video("X0rQZC4bARU", "Part 11: Geprek sambal ijo keriting"),
  video("uVid4iZhQVA", "Part 12: Geprek sambal teri"),
  video("9XvVsDvRP8k", "Part 13: Geprek sambal hitam kecap"),
  video("4DRnxp4e6CA", "Part 14: Geprek sambal limo"),
  video("LQIVtrrQsIg", "Part 15: Geprek sambal keju cheddar"),
  video("Lo6md5dL76Y", "Part 16: Geprek sambal mozzarella"),
];

export const KELAS_GEPREK: Kelas = {
  slug: "training-ayam-geprek",
  judul: "Training Online Bisnis Ayam Geprek",
  kelompok: "kursus",
  ringkas: "Dari bumbu marinasi sampai 12 varian sambal, lengkap dengan takaran tertulis dan video cara jualannya.",
  bagian: [
    { judul: "Video praktik", isi: VIDEO_GEPREK },
    {
      judul: "Panduan tertulis",
      isi: [
        { id: "panduan-bumbu-dan-tepung", judul: "Takaran bumbu, tepung, dan celupan", jenis: "panduan", mb: 0 },
        { id: "panduan-sambal-original", judul: "Sambal geprek original", jenis: "panduan", mb: 0 },
        { id: "panduan-varian-sambal", judul: "Racikan varian sambal per potong ayam", jenis: "panduan", mb: 0 },
      ],
    },
    { judul: "Bonus: daftar ojol", isi: [video("EN5APsc7Hlk", "Cara daftar GoFood dan GrabFood")] },
    {
      judul: "Bonus: melejitkan omzet",
      isi: [
        video("HE6rmR_4M_8", "Melejitkan omzet bisnis, part 1"),
        video("YUJQCU5pAVs", "Melejitkan omzet bisnis, part 2"),
        video("Q8GKXL4yyvs", "Melejitkan omzet bisnis, part 3"),
        video("wJJhQEjlLRY", "Melejitkan omzet bisnis, part 4"),
        video("lFqwOydFRCo", "Melejitkan omzet bisnis, part 5"),
      ],
    },
    {
      judul: "Bonus: jualan saat krisis",
      isi: [
        video("mQoR8K28dJ8", "Tips bisnis laris manis saat krisis, part 1"),
        video("2R050QgQPUw", "Tips bisnis laris manis saat krisis, part 2"),
      ],
    },
  ],
};
