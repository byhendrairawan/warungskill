// Tipe & kategori resep. Dipisah dari data resep supaya komponen klien
// bisa memakainya tanpa ikut memuat seluruh isi resep ke bundle JavaScript.

export type Kategori = "camilan-gurih" | "camilan-manis" | "makanan-berat" | "minuman" | "frozen" | "jajanan-dunia" | "minuman-dunia";

export const KATEGORI: Record<Kategori, { nama: string; warna: string }> = {
  "camilan-gurih": { nama: "Camilan Gurih", warna: "#F97316" },
  "camilan-manis": { nama: "Camilan Manis", warna: "#EC4899" },
  "makanan-berat": { nama: "Makanan Berat", warna: "#16A34A" },
  minuman: { nama: "Minuman", warna: "#0EA5E9" },
  frozen: { nama: "Frozen Food", warna: "#6366F1" },
  "jajanan-dunia": { nama: "Jajanan Kekinian Dunia", warna: "#DB2777" },
  "minuman-dunia": { nama: "Minuman Kekinian Dunia", warna: "#7C3AED" },
};

export type Langkah = { t: string; menit?: number };

export type Resep = {
  slug: string;
  nama: string;
  kategori: Kategori;
  emoji: string;
  asal?: string; // negara asal tren, mis. "Korea Selatan"
  nonHalal?: boolean; // mengandung babi / bahan non-halal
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
  "slug" | "nama" | "kategori" | "emoji" | "asal" | "nonHalal" | "kesulitan" | "durasiMenit" | "hasil" | "satuan" | "hargaJual" | "gasPerMasak" | "bahan" | "kemasan" | "alat"
>;
