// Tipe & kategori resep. Dipisah dari data resep supaya komponen klien
// bisa memakainya tanpa ikut memuat seluruh isi resep ke bundle JavaScript.

/** Kelompok resep menurut JENIS makanan. Negara asal dicatat terpisah di `asal`. Urutan di sini = urutan tampil. */
export type Kategori = "makanan-berat" | "jajanan-gurih" | "kue-manis" | "roti" | "dessert" | "rujak-salad" | "minuman" | "frozen";

export const KATEGORI: Record<Kategori, { nama: string; pendek: string; warna: string }> = {
  "makanan-berat": { nama: "Makanan Berat", pendek: "Makanan berat", warna: "#16A34A" },
  "jajanan-gurih": { nama: "Jajanan Gurih", pendek: "Gurih", warna: "#F97316" },
  "kue-manis": { nama: "Kue & Jajanan Manis", pendek: "Kue manis", warna: "#EC4899" },
  roti: { nama: "Roti & Roti Bakar", pendek: "Roti", warna: "#B45309" },
  dessert: { nama: "Dessert, Puding & Es Krim", pendek: "Dessert", warna: "#DB2777" },
  "rujak-salad": { nama: "Rujak & Salad", pendek: "Rujak & salad", warna: "#65A30D" },
  minuman: { nama: "Minuman", pendek: "Minuman", warna: "#0EA5E9" },
  frozen: { nama: "Frozen Food", pendek: "Frozen", warna: "#6366F1" },
};

/** Kategori lama (sebelum dikelompokkan per jenis), supaya tautan lama /resep?kategori=... tetap jalan */
export const KATEGORI_LAMA: Record<string, Kategori> = {
  "camilan-gurih": "jajanan-gurih",
  "camilan-manis": "kue-manis",
  "minuman-dunia": "minuman",
};

export type Langkah = { t: string; menit?: number };

export type Resep = {
  slug: string;
  nama: string;
  kategori: Kategori;
  emoji: string;
  asal?: string; // negara asal tren, mis. "Korea Selatan"
  nonHalal?: boolean; // mengandung babi / bahan non-halal
  sumber?: string; // slug kelas/ebook asal resep (lihat data/materi.ts), mis. "puding"
  bahanAsli?: string[]; // takaran untuk memasak, per bagian (baris berakhir ":" adalah judul bagian)
  deskripsi: string;
  kesulitan: "Mudah" | "Sedang";
  durasiMenit: number;
  hasil: number; // jumlah porsi/pcs per batch
  satuan: string; // pcs, porsi, cup, box
  hargaJual: number; // saran harga jual per satuan
  hargaPasar: [number, number];
  gasPerMasak: number; // perkiraan biaya gas per batch (Rp)
  bahan: [string, number][]; // [key bahan, jumlah dipakai]
  kemasan: [string, number][];
  alat: string[];
  langkah: Langkah[];
  tips: string[];
};

/** Data minimal untuk kartu daftar & hitung modal (tanpa deskripsi, langkah, tips). */
export type ResepKartu = Pick<
  Resep,
  "slug" | "nama" | "kategori" | "emoji" | "asal" | "nonHalal" | "sumber" | "kesulitan" | "durasiMenit" | "hasil" | "satuan" | "hargaJual" | "gasPerMasak" | "bahan" | "kemasan" | "alat"
>;
