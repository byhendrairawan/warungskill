// Kelas video singkat: video pilihan dari materi kelas, dikelompokkan per topik bisnis & praktik resep.
// Video tetap diputar dari halaman materi kelas (/kelas/<slug>/<id>).

import { KELAS_GEPREK, VIDEO_GEPREK } from "./materi-geprek";

export type VideoSingkat = { kelas: string; id: string; judul: string; mb: number };
export type TopikVideo = { k: string; judul: string; sub: string; grup: "bisnis" | "praktik"; video: VideoSingkat[] };

export const TOPIK_VIDEO: TopikVideo[] = [
  { k: "ojol", judul: "Jualan di GoFood & GrabFood", sub: "Daftar, atur halaman toko, dan mulai terima order", grup: "bisnis", video: [
    { kelas: "food-delivery", id: "1hL616Fh4dk0_YoX8LB_Hhr42kE01NmnJ", judul: "1.3 Kenapa harus gofood dan grabfood", mb: 40.7 },
    { kelas: "food-delivery", id: "1aPqtNzP3Nfr5wY_KtxigM0p5ZXudQRXV", judul: "1.4 Ghost resto", mb: 18.2 },
    { kelas: "food-delivery", id: "1cwnfLxLj-Axh-3-4a8uL4N5hPWwctZ35", judul: "3.1 Persiapan daftar gofood dan grabfood", mb: 17.0 },
    { kelas: "food-delivery", id: "1Wncv782ZIHp2wa_LhYhK0o6aNth0DXzJ", judul: "3.2 Tahapan daftar gofood", mb: 24.7 },
    { kelas: "food-delivery", id: "18JAgG75PvcE0q2uAFs4C5FcbAIDiKKto", judul: "3.4 Tahapan daftar grabfood", mb: 15.6 },
    { kelas: "food-delivery", id: "1yVGPGode7cVnVz5KUpZ7kggWPJltrHIg", judul: "4.1 Optimasi merchant page Nama Outlet", mb: 29.9 },
    { kelas: "food-delivery", id: "1zVS7KqkTDEe282abV07l7lHSkzqp381c", judul: "4.3 Optimasi merchant page Title Dan Deskripsi", mb: 25.3 },
  ] },
  { k: "rating", judul: "Rating & promo di aplikasi", sub: "Jaga bintang tetap tinggi & pakai promo yang tepat", grup: "bisnis", video: [
    { kelas: "food-delivery", id: "1JgOwAT14FbRsa8jHtjEpUq9zkqFmwClG", judul: "5.1 Pentingnya Rating", mb: 18.3 },
    { kelas: "food-delivery", id: "10V7MfBTXAyFecoOmU4wTNV_LZeUQKoHb", judul: "5.2 Rule Rating", mb: 22.2 },
    { kelas: "food-delivery", id: "1YFT5Z1RGnE_Xd5fS-294xzP6BYDMSpEb", judul: "5.3 Tips Rating", mb: 23.1 },
    { kelas: "food-delivery", id: "1B-vZhIMTB3LQynJczdO_Yjh6t6tUZtAi", judul: "6.2 Promo itu Penting !", mb: 37.3 },
    { kelas: "food-delivery", id: "14CLYQCyqVcdXr4SMZ3C8U4YfXHe8nGlS", judul: "6.3 Syarat dan ketentuan promo", mb: 12.1 },
    { kelas: "food-delivery", id: "1o5OMcXxpr7IGJ71RE9baj1uY4U5u2_IB", judul: "6.4 Manfaat promo", mb: 11.0 },
  ] },
  { k: "strategi", judul: "Strategi usaha kuliner online", sub: "Riset pesaing, kenali pembeli, susun konten", grup: "bisnis", video: [
    { kelas: "food-delivery", id: "1hoWkwiD3nBf9kG0hRmAkxK9WUOdZurDg", judul: "2.2 Riset dan analisa kompetitor", mb: 136.6 },
    { kelas: "food-delivery", id: "1223W_kRLL8FMT7xxGGTES8nEiawCviaU", judul: "2.3 Buyer persona", mb: 21.2 },
    { kelas: "food-delivery", id: "1HstBSzdbvpjR6h2G0SHHkZc-pMFOTf8z", judul: "2.6 Kuliner online Sop Makanan Online", mb: 18.0 },
    { kelas: "food-delivery", id: "10QA1AXKK3GotpBgCJpCvD3LvRBPFn48n", judul: "2.7 Kuliner online Strategi Marketing", mb: 15.6 },
    { kelas: "food-delivery", id: "1flcrlFWNtaWYqxYcFHDL9rPzA7N9q0ab", judul: "2.9 Kuliner online Konten Strategi", mb: 20.7 },
  ] },
  { k: "omzet", judul: "Naikkan omzet & atur usaha", sub: "Untung naik tanpa harus menambah pembeli", grup: "bisnis", video: [
    { kelas: "foodiz", id: "1WVSGe7Lr8_WpOcgMKQu_xvJvkf1OUL8P", judul: "Bagaimana Meningkatkan Omset & Profit Tanpa Menambah Jumlah Konsumen", mb: 69.9 },
    { kelas: "foodiz", id: "1LUVjyiVw2v0S_aShlEgGjfYH_jffRnbb", judul: "Memahami Logika Membangun Bussiness Model Canvas (Design Thinking)", mb: 60.2 },
    { kelas: "foodiz", id: "1-XfNuE5wpAoEYmiQQQ8-I4PWF9Y_OajZ", judul: "SOP proses pembelian", mb: 41.5 },
    { kelas: "foodiz", id: "1QgdesUWloj-PkS3QfVAPG-dt6XaytU32", judul: "Peranan Vendor dalam Kegiatan Operasional Industri Kuliner", mb: 44.9 },
  ] },
  { k: "produk", judul: "Pilih produk yang laku", sub: "Cara menilai menu sebelum dijual", grup: "bisnis", video: [
    { kelas: "branding", id: "1qNEzJ3SwuNsK5QBjKa1mNv5FW1EE9Vzo", judul: "12. Evaluasi produk yang bagus dan pas untuk dijual", mb: 51.3 },
  ] },
  { k: "geprek", judul: "Praktik: ayam geprek", sub: "Bumbu, ayam crispy, dan 12 varian sambal", grup: "praktik", video: VIDEO_GEPREK.map((m) => ({ kelas: KELAS_GEPREK.slug, id: m.id, judul: m.judul, mb: m.mb })) },
  { k: "sambal", judul: "Sambal & saus andalan", sub: "Resep sambal & saus yang bikin pelanggan balik", grup: "praktik", video: [
    { kelas: "pentol", id: "1WjmYKGn3r2CEE1IxzH7vEzaVIDfZa3_R", judul: "Sambal Merah", mb: 52.9 },
    { kelas: "pentol", id: "1di4pv_Nwnl855ChwjDXwl8mMd4inRKqh", judul: "Sambel Ijo", mb: 35.3 },
    { kelas: "pentol", id: "1zqgx7yt5ESt5yMef_t99x5ml8b3SuBl7", judul: "Sambal Gocujang", mb: 67.4 },
    { kelas: "pentol", id: "1UPxaM22LCiFhlSQJ9u9sj_Ec6IaIKg3-", judul: "Saus Kacang", mb: 101.8 },
    { kelas: "pentol", id: "1tKPBjpShnnkn90z2uJ-kRHvi1VpDySpi", judul: "Saus Takoyaki", mb: 23.9 },
  ] },
  { k: "pentol", judul: "Praktik: pentol aneka varian", sub: "Dari adonan sampai cara penyajian yang laku", grup: "praktik", video: [
    { kelas: "pentol", id: "1onqKQZHEU3mG3F7XANSPvHKI3nnqJpBn", judul: "Pentol Lava", mb: 39.0 },
    { kelas: "pentol", id: "1D4VmEVqVmVxn4kgAjujkbX-OAbB6ne_z", judul: "Pentol Tahu", mb: 37.5 },
    { kelas: "pentol", id: "1LgdwgncpgWi_sHp3a5ngoiqSI2G-tUXD", judul: "Pentol Jamur", mb: 38.9 },
    { kelas: "pentol", id: "10SVA2l-ANWfzOPQNazccoFzvphGxDLUN", judul: "Varian Mercon", mb: 64.1 },
    { kelas: "pentol", id: "1SshYALwI34jkwBTsMmNqfULQ09nzsTbi", judul: "Penyajian Pentol Bakar", mb: 39.8 },
    { kelas: "pentol", id: "1qzYF3bEg2NGoY_xaBPDmZO1TZvbyFP1Y", judul: "Penyajian Pentol Frozen", mb: 24.6 },
    { kelas: "pentol", id: "1qF_luaYnrl8i7szBB-wKMDJ2T7JHyT5r", judul: "Tips Berbisnis Juragan Pentol", mb: 47.5 },
  ] },
  { k: "dimsum", judul: "Praktik: dimsum & bapao", sub: "Kulit, isian, sampai saus pelengkap", grup: "praktik", video: [
    { kelas: "dimsum", id: "1tehNRLtWG6W3A-xJMbFEorq6aod447BY", judul: "1. membuat kulit dimsum", mb: 81.9 },
    { kelas: "dimsum", id: "1LSBuS2P5LZBdx0ZIUt8WViaNEe7B99bw", judul: "3. membuat saus merah", mb: 30.0 },
    { kelas: "dimsum", id: "1j-woCIJQ8zCCWl859HzuipibogdGAdmr", judul: "1. Membuat Chili Oil", mb: 69.2 },
    { kelas: "dimsum", id: "1KNDO2dTPrK_AHIdUhtgejDAT1CWHjifk", judul: "5. Membuat Kwotie", mb: 53.3 },
    { kelas: "dimsum", id: "1jjJO2XTM7YqXPAXFL5mSwxkBLDBzrruq", judul: "7. Membuat Pangsit Udang", mb: 62.4 },
    { kelas: "dimsum", id: "1yHhKoyo9hF018YsI93iiYEGnXPRQQibW", judul: "13. membuat Mantau", mb: 35.8 },
  ] },
];

/** Kata kunci nama resep → topik praktik yang relevan */
const KUNCI: [RegExp, string][] = [
  [/geprek/i, "geprek"],
  [/pentol|bakso|cilok|cimol|baso/i, "pentol"],
  [/dimsum|dim sum|siomay|siomai|hakau|kwotie|kwo tiek|pangsit|bapao|bakpao|mantau|lumpia|ekkado/i, "dimsum"],
  [/sambal|sambel|saus|chili oil/i, "sambal"],
];

/** Video yang cocok untuk satu resep (berdasarkan nama), maksimal `maks` video */
export function videoUntukResep(nama: string, maks = 4): { topik: TopikVideo; video: VideoSingkat[] } | null {
  const k = KUNCI.find(([re]) => re.test(nama))?.[1];
  const t = k ? TOPIK_VIDEO.find((x) => x.k === k) : undefined;
  if (!t) return null;
  // Video yang judulnya memuat kata khas dari nama resep (bukan kata topiknya, mis. "pentol") diletakkan paling depan
  const kata = nama.toLowerCase().split(/\s+/).filter((w) => w.length >= 3 && w !== "ayam" && !KUNCI.some(([re]) => re.test(w)));
  const skor = (v: VideoSingkat) => kata.filter((w) => v.judul.toLowerCase().includes(w)).length;
  const urut = [...t.video].sort((a, b) => skor(b) - skor(a));
  return { topik: t, video: urut.slice(0, maks) };
}

