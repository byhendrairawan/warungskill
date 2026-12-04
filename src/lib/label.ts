// Generator label kemasan PIRT: komposisi dari resep, alergen, tanggal produksi & kedaluwarsa, kode produksi.
// Isi label mengikuti unsur wajib label pangan IRT (Peraturan BPOM No. 22/2018): nama produk, komposisi,
// berat/isi bersih, nama & alamat produsen, nomor P-IRT, tanggal kedaluwarsa, kode produksi.

import type { Kategori } from "@/data/kategori";
import type { Satuan } from "@/data/bahan";

export type Simpan = "ruang" | "kulkas" | "beku";

export const NAMA_SIMPAN: Record<Simpan, string> = {
  ruang: "Suhu ruang",
  kulkas: "Kulkas (0–5°C)",
  beku: "Freezer (-18°C)",
};

export const SARAN_SIMPAN: Record<Simpan, string> = {
  ruang: "Simpan di tempat sejuk & kering, hindari sinar matahari langsung.",
  kulkas: "Simpan di lemari es 0–5°C. Habiskan setelah dibuka.",
  beku: "Simpan beku -18°C. Jangan dibekukan ulang setelah dicairkan.",
};

/**
 * Perkiraan umur simpan (hari) untuk produk rumahan tanpa pengawet.
 * Angka konservatif; 0 artinya tidak disarankan disimpan dengan cara itu.
 */
export const UMUR_SIMPAN: Record<Kategori, Record<Simpan, number>> = {
  "makanan-berat": { ruang: 1, kulkas: 2, beku: 30 },
  "jajanan-gurih": { ruang: 1, kulkas: 3, beku: 30 },
  "kue-manis": { ruang: 2, kulkas: 5, beku: 30 },
  roti: { ruang: 3, kulkas: 5, beku: 30 },
  dessert: { ruang: 0, kulkas: 3, beku: 14 },
  "rujak-salad": { ruang: 0, kulkas: 1, beku: 0 },
  minuman: { ruang: 0, kulkas: 2, beku: 0 },
  frozen: { ruang: 0, kulkas: 3, beku: 90 },
};

export const SIMPAN_AWAL: Record<Kategori, Simpan> = {
  "makanan-berat": "ruang",
  "jajanan-gurih": "ruang",
  "kue-manis": "ruang",
  roti: "ruang",
  dessert: "kulkas",
  "rujak-salad": "kulkas",
  minuman: "kulkas",
  frozen: "beku",
};

/** Perkiraan berat (gram) per satuan non-gram, hanya untuk mengurutkan komposisi. */
const BERAT_SATUAN: Record<Satuan, number> = { gram: 1, ml: 1, butir: 55, buah: 100, lembar: 10, pcs: 20 };

/** Nama bahan katalog → nama ringkas untuk label ("Tepung terigu serbaguna" → "Tepung terigu"). */
export function namaLabel(nama: string): string {
  let n = nama.replace(/\s*\(.*?\)\s*/g, " ").split(/\s+\/\s+|\//)[0];
  n = n.replace(/\b(serbaguna|kupas|segar|bersih|halus|kering|matang|instan|plain|kerok|beku|pipil|culinary|tebal|uht)\b/gi, "");
  n = n.replace(/\s+/g, " ").trim();
  return n ? n[0].toUpperCase() + n.slice(1).toLowerCase() : nama;
}

/** Bahan pakai sendiri yang tidak dicantumkan (habis dipakai, bukan bagian produk). */
const BUKAN_KOMPOSISI = /^(gas|listrik|air galon)$/i;

/** Komposisi diurutkan dari jumlah terbanyak, nama dobel digabung. */
export function komposisi(bahan: { nama: string; jumlah: number; satuan: Satuan | string }[]): string[] {
  const total = new Map<string, number>();
  for (const b of bahan) {
    const n = namaLabel(b.nama);
    if (!n || BUKAN_KOMPOSISI.test(n)) continue;
    let g = b.jumlah * (BERAT_SATUAN[b.satuan as Satuan] ?? 1);
    // Minyak untuk menggoreng hanya sedikit yang terserap ke makanan (±15%)
    if (/^minyak goreng$/i.test(n) && g >= 200) g *= 0.15;
    total.set(n, (total.get(n) ?? 0) + g);
  }
  return [...total.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
}

// Alergen utama (Peraturan BPOM 31/2018 & daftar alergen umum)
const ALERGEN: { nama: string; pola: RegExp }[] = [
  { nama: "gluten (gandum)", pola: /\b(terigu|gandum|roti|mie|mi telur|makaroni|panir|biskuit|tortilla|kulit lumpia|kulit dimsum|pangsit|puff pastry|croissant|tepung bumbu|baguette|pasta)\b/i },
  { nama: "telur", pola: /\b(telur|mayones|mayo)\b/i },
  { nama: "susu", pola: /\b(susu|skm|keju|mentega|butter|krim|cream|whip|yoghurt|yogurt|mozzarella|cheese)\b/i },
  { nama: "kacang tanah", pola: /\bkacang tanah\b/i },
  { nama: "kedelai", pola: /\b(kedelai|tahu|tempe|kecap|tauco|oncom|miso|gochujang)\b/i },
  { nama: "ikan", pola: /\b(ikan|tenggiri|teri|tuna|kecap ikan|fish sauce)\b/i },
  { nama: "udang/krustasea", pola: /\b(udang|ebi|petis|terasi|kepiting|rajungan)\b/i },
  { nama: "wijen", pola: /\bwijen\b/i },
  { nama: "kacang pohon", pola: /\b(almond|mete|kenari|pistachio|hazelnut|walnut|pecan)\b/i },
];

export function alergen(daftar: string[]): string[] {
  const teks = daftar.join(", ");
  return ALERGEN.filter((a) => a.pola.test(teks)).map((a) => a.nama);
}

/** Tanggal "YYYY-MM-DD" (zona lokal) ditambah n hari. */
export function tambahHari(tgl: string, n: number): string {
  const [y, m, d] = tgl.split("-").map(Number);
  const t = new Date(y, m - 1, d + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-12-04" → "04 Des 2026" */
export function tanggalLabel(tgl: string): string {
  const [y, m, d] = tgl.split("-").map(Number);
  if (!y || !m || !d) return "";
  return `${String(d).padStart(2, "0")} ${BULAN[m - 1]} ${y}`;
}

/** Kode produksi: tanggal produksi + kode batch, mis. "041226-A". */
export function kodeProduksi(tgl: string, batch = "A"): string {
  const [y, m, d] = tgl.split("-");
  if (!y || !m || !d) return "";
  return `${d}${m}${y.slice(2)}-${(batch || "A").toUpperCase().slice(0, 3)}`;
}

/** Nomor P-IRT terdiri dari 15 digit (boleh ditulis berspasi/bertitik). */
export const pirtValid = (v: string) => v.replace(/[^0-9]/g, "").length === 15;

/** Ukuran stiker dalam milimeter. Gambar dibuat 12 px/mm (±300 dpi) supaya tajam saat dicetak. */
export const UKURAN_LABEL = [
  { k: "kotak-5", n: "Kotak 5×5 cm", w: 50, h: 50 },
  { k: "persegi-8x5", n: "Persegi 8×5 cm", w: 80, h: 50 },
  { k: "persegi-10x6", n: "Persegi 10×6 cm", w: 100, h: 60 },
  { k: "tegak-6x9", n: "Tegak 6×9 cm", w: 60, h: 90 },
] as const;
export type UkuranK = (typeof UKURAN_LABEL)[number]["k"];
export const PX_PER_MM = 12;

/** Berapa label muat di kertas A4 (210×297 mm) dengan margin 8 mm dan jarak potong 3 mm. */
export function muatA4(w: number, h: number) {
  const kol = Math.max(1, Math.floor((210 - 16 + 3) / (w + 3)));
  const bar = Math.max(1, Math.floor((297 - 16 + 3) / (h + 3)));
  return { kol, bar, total: kol * bar };
}
