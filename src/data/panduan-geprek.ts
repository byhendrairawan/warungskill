// Panduan tertulis kelas Training Online Bisnis Ayam Geprek. Takarannya persis dari materi training.
// Versi untuk 10 porsi dengan hitungan HPP ada di resep-ebook-ayam-geprek.ts.

/** `foto` = nama berkas di public/resep tanpa .webp */
type BagianPanduan = { judul: string; foto?: string; bahan?: string[]; langkah?: string[]; catatan?: string };
type Tautan = { href: string; teks: string };
export type Panduan = { pembuka?: string; bagian: BagianPanduan[]; catatan?: string; video: string[]; resep: Tautan[] };

export const PANDUAN: Record<string, Panduan> = {
  "panduan-bumbu-dan-tepung": {
    pembuka: "Bumbu 1 untuk ayam dan sambal, bumbu mix untuk tepung. Keduanya campuran kering, jadi bisa dibuat sekaligus.",
    bagian: [
      { judul: "Bumbu 1 (marinasi)", bahan: ["48 gram bawang putih bubuk", "60 gram garam (4 sdm)", "36 gram kaldu bubuk, mis. Royco (4 sachet kecil)", "4 gram lada bubuk (1 sachet)"], langkah: ["Campur semua bahan sampai rata."] },
      { judul: "Bumbu mix (untuk tepung)", bahan: ["150 gram garam (10 sdm)", "90 gram kaldu bubuk, mis. Royco (10 sachet kecil)", "10 gram soda kue"], langkah: ["Campur semua bahan sampai rata."] },
      { judul: "Marinasi ayam", bahan: ["1 ekor ayam, potong 10", "1 sdm bumbu 1"], langkah: ["Taburi ayam dengan bumbu 1, lalu aduk sampai merata."] },
      { judul: "Tepung mix", bahan: ["1 kg tepung terigu", "3 sdm bumbu mix"], langkah: ["Taburi terigu dengan bumbu mix, lalu aduk sampai rata."] },
      { judul: "Celupan", bahan: ["1 butir telur", "5 sdm tepung mix", "2 liter air"], langkah: ["Aduk telur dengan tepung mix.", "Tuang air, aduk sampai tidak menggumpal."] },
    ],
    catatan: "Cara menepungi dan menggoreng ada di video Part 2. Suhu minyak dan lama menggoreng ada di resep di bawah.",
    video: ["CMw5MI_f8-4", "jMlqEmYkcSE"],
    resep: [{ href: "/resep/ayam-geprek-sambal-original", teks: "Ayam Geprek Sambal Original" }],
  },
  "panduan-sambal-original": {
    pembuka: "Sambal ini jadi dasar varian sambal lainnya. Siapkan bumbu 1 dulu.",
    bagian: [
      {
        judul: "Sambal geprek original",
        bahan: ["10 sendok sayur minyak", "250 gram cabai rawit merah", "250 gram cabai merah keriting", "200 ml air, kurang lebih", "2 sdm bumbu 1", "2 sdm gula pasir", "Minyak sayur untuk menutup sambal"],
        langkah: [
          "Panaskan minyak, lalu goreng kedua cabai sampai setengah matang. Angkat dan tiriskan.",
          "Masukkan cabai ke blender, tambah air kira-kira setengah tinggi cabai. Blender kasar.",
          "Goreng cabai blender dengan sisa minyak tadi. Tambahkan bumbu 1 dan gula pasir.",
          "Masak sampai mengental dan airnya surut, lalu angkat.",
          "Pindahkan ke toples atau baskom. Tuang minyak sayur sampai kira-kira setengah ruas jari di atas sambal.",
        ],
      },
      { judul: "Penyajian", langkah: ["Geprek ayam, lalu siram 2 sdm sambal untuk 1 potong."] },
    ],
    video: ["RzL2kekt4RU", "uz7PJtd2l-A"],
    resep: [{ href: "/resep/ayam-geprek-sambal-original", teks: "Ayam Geprek Sambal Original" }, { href: "/resep/sambal-geprek-original", teks: "Sambal Geprek Original" }],
  },
  "panduan-varian-sambal": {
    pembuka: "Takaran untuk 1 potong ayam. Ulek semua bahannya sampai rata, lalu siram di atas ayam yang sudah digeprek.",
    bagian: [
      {
        judul: "Bahan yang disiapkan",
        bahan: ["Sambal geprek original", "Terasi, goreng sebentar lalu tumbuk halus", "Gula merah, tumbuk halus", "Bawang merah, goreng setengah matang", "Bawang putih", "Kecap manis", "Kacang tanah goreng", "Ikan teri, goreng matang", "Cabai hijau keriting, goreng setengah matang", "Jeruk limau, belah dua", "Keju cheddar", "Keju mozzarella"],
      },
      { judul: "Original", foto: "training-geprek-original", bahan: ["2 sdm sambal original"], catatan: "Langsung disiram, tanpa diulek lagi." },
      { judul: "Terasi", foto: "training-geprek-terasi", bahan: ["1,5 sdm sambal original", "1/4 sdt terasi goreng halus", "1/4 sdt gula merah"] },
      { judul: "Bawang", foto: "training-geprek-bawang", bahan: ["1,5 sdm sambal original", "2 siung bawang merah goreng"] },
      { judul: "Hitam", foto: "training-geprek-hitam", bahan: ["1,5 sdm sambal original", "1 sdt kecap manis"] },
      { judul: "Kacang", foto: "training-geprek-kacang", bahan: ["1 sdm sambal original", "10 biji kacang tanah goreng", "1/4 siung bawang putih"] },
      { judul: "Pedas manis", foto: "training-geprek-pedas-manis", catatan: "Takarannya tidak tertulis di materi. Ikuti video Part 6." },
      { judul: "Tomat", foto: "training-geprek-tomat", catatan: "Takarannya tidak tertulis di materi. Ikuti video Part 7." },
      { judul: "Ijo keriting", foto: "training-geprek-cabai-hijau", catatan: "Takarannya tidak tertulis di materi. Ikuti video Part 11." },
      { judul: "Teri", foto: "training-geprek-teri", catatan: "Takarannya tidak tertulis di materi. Ikuti video Part 12." },
      { judul: "Limo", foto: "training-geprek-jeruk-limau", catatan: "Takarannya tidak tertulis di materi. Ikuti video Part 14." },
      { judul: "Keju cheddar", foto: "training-geprek-keju", catatan: "Takarannya tidak tertulis di materi. Ikuti video Part 15." },
      { judul: "Mozzarella", foto: "training-geprek-mozzarella", catatan: "Takarannya tidak tertulis di materi. Ikuti video Part 16." },
    ],
    video: ["pTXoAH833m0", "SASeCE2bCfI", "jFDL44t4nIg", "HuKHuGYgECw", "4xrExFOv1M4", "tX1GvSIreRo", "X0rQZC4bARU", "uVid4iZhQVA", "9XvVsDvRP8k", "4DRnxp4e6CA", "LQIVtrrQsIg", "Lo6md5dL76Y"],
    resep: [
      { href: "/resep/ayam-geprek-sambal-terasi", teks: "Ayam Geprek Sambal Terasi" },
      { href: "/resep/ayam-geprek-sambal-bawang", teks: "Ayam Geprek Sambal Bawang" },
      { href: "/resep/ayam-geprek-sambal-hitam", teks: "Ayam Geprek Sambal Hitam" },
      { href: "/resep/ayam-geprek-sambal-kacang", teks: "Ayam Geprek Sambal Kacang" },
    ],
  },
};

/** Panduan tertulis yang membahas satu video, supaya takarannya bisa dibuka dari halaman videonya */
export const panduanUntukVideo = (id: string) => Object.keys(PANDUAN).find((k) => PANDUAN[k].video.includes(id));
