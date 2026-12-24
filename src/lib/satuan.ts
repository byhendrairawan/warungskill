// Konversi satuan & susut bahan.
// Pola diambil dari kalkulator food cost open-source (Open Pantry food-cost-calculator, MIT;
// recipe-costing-plate-pricing, MIT): harga dihitung di satuan dasar (gram/ml/butir),
// satuan berat & volume TIDAK dikonversi satu sama lain, dan susut "membagi" bukan "mengalikan".
// Kode ditulis ulang sendiri; tidak ada kode yang disalin.

/** Satuan beli yang lebih besar per satuan dasar, beserta faktornya. */
const SATUAN_BESAR: Record<string, { satuan: string; faktor: number }[]> = {
  gram: [{ satuan: "kg", faktor: 1000 }, { satuan: "ons", faktor: 100 }],
  ml: [{ satuan: "liter", faktor: 1000 }],
  butir: [{ satuan: "lusin", faktor: 12 }],
  buah: [{ satuan: "lusin", faktor: 12 }],
  pcs: [{ satuan: "lusin", faktor: 12 }],
  lembar: [{ satuan: "lusin", faktor: 12 }],
};

/** Pilihan satuan untuk kolom "isi kemasan" dari satuan pakai, mis. gram → [gram, kg, ons]. */
export function pilihanSatuanBeli(dasar: string): string[] {
  return [dasar, ...(SATUAN_BESAR[dasar]?.map((s) => s.satuan) ?? [])];
}

/** Berapa satuan dasar dalam 1 satuan beli. 1 bila sama atau tidak dikenal. */
export function faktorSatuan(dasar: string, beli: string | undefined): number {
  if (!beli || beli === dasar) return 1;
  return SATUAN_BESAR[dasar]?.find((s) => s.satuan === beli)?.faktor ?? 1;
}

const ALIAS: Record<string, string> = {
  g: "gram", gr: "gram", gram: "gram", kg: "kg", kilo: "kg", kilogram: "kg", ons: "ons",
  ml: "ml", liter: "liter", l: "liter", lt: "liter", ltr: "liter",
  butir: "butir", btr: "butir", buah: "buah", bh: "buah", pcs: "pcs", biji: "pcs", lembar: "lembar", lbr: "lembar", lusin: "lusin",
};

/** Satuan dasar dan faktornya, mis. "kg" → { dasar: "gram", faktor: 1000 }. */
function keDasar(satuan: string): { dasar: string; faktor: number } | null {
  const s = ALIAS[satuan.trim().toLowerCase()];
  if (!s) return null;
  if (SATUAN_BESAR[s]) return { dasar: s, faktor: 1 };
  for (const [dasar, besar] of Object.entries(SATUAN_BESAR)) {
    const b = besar.find((x) => x.satuan === s);
    if (b && s !== "lusin") return { dasar, faktor: b.faktor };
  }
  return s === "lusin" ? { dasar: "lusin", faktor: 1 } : null;
}

/**
 * Ubah jumlah dari satu satuan ke satuan lain bila sejenis (kg ↔ gram, liter ↔ ml).
 * null bila tidak bisa (mis. gram ↔ ml), supaya stok tidak dikurangi dengan angka yang salah.
 */
export function konversi(jumlah: number, dari: string, ke: string): number | null {
  if (dari.trim().toLowerCase() === ke.trim().toLowerCase()) return jumlah;
  const a = keDasar(dari);
  const b = keDasar(ke);
  if (!a || !b) return null;
  if (a.dasar === b.dasar) return (jumlah * a.faktor) / b.faktor;
  // lusin ↔ butir/buah/pcs/lembar
  if (a.dasar === "lusin" && SATUAN_BESAR[b.dasar]?.some((x) => x.satuan === "lusin")) return (jumlah * 12) / b.faktor;
  if (b.dasar === "lusin" && SATUAN_BESAR[a.dasar]?.some((x) => x.satuan === "lusin")) return (jumlah * a.faktor) / 12;
  return null;
}

/** Susut dibatasi 0–90% supaya tidak membagi dengan nol. */
export const batasSusut = (p: number | undefined) => Math.min(Math.max(Number(p) || 0, 0), 90);

/** Berat kotor yang harus dibeli supaya dapat `bersih` setelah dikupas/dibuang. Susut membagi, bukan mengalikan. */
export const beratKotor = (bersih: number, susutPersen: number | undefined) => bersih / (1 - batasSusut(susutPersen) / 100);

/** Perkiraan susut umum di dapur rumahan (bagian yang terbuang: kulit, tulang, kepala). Hanya saran. */
const SUSUT_UMUM: [RegExp, number, string][] = [
  [/udang/, 45, "kepala & kulit"],
  [/ikan (utuh|nila|lele|mas|gurame|kembung|bandeng)|ikan$/, 40, "kepala, sisik & tulang"],
  [/ayam (utuh|kampung|potong)|ayam$/, 30, "tulang & lemak"],
  [/cumi/, 20, "isi & kulit"],
  [/kelapa (butir|utuh)/, 50, "batok & air"],
  [/nanas/, 45, "kulit & hati"],
  [/pepaya|semangka|melon/, 35, "kulit & biji"],
  [/kentang|singkong|ubi|talas/, 20, "kulit"],
  [/wortel|labu/, 15, "kulit & ujung"],
  [/bawang (merah|putih|bombay)/, 12, "kulit"],
  [/kangkung|bayam|sawi|kol|kubis/, 25, "batang & daun layu"],
];

export function saranSusut(nama: string): { persen: number; alasan: string } | null {
  const n = nama.trim().toLowerCase();
  if (!n || /fillet|kupas|bersih|giling|cincang|parut|bubuk|tepung|kaleng|frozen/.test(n)) return null;
  const t = SUSUT_UMUM.find(([re]) => re.test(n));
  return t ? { persen: t[1], alasan: t[2] } : null;
}

/**
 * Isi kemasan yang mencurigakan: harga ribuan tapi isinya cuma 1–10 gram/ml.
 * Biasanya maksudnya 1 kg / 1 liter, dan HPP jadi 1000x lipat.
 */
export function isiMencurigakan(i: { satuan: string; isiBeli: number; hargaBeli: number; satuanBeli?: string }) {
  if (!["gram", "ml"].includes(i.satuan) || faktorSatuan(i.satuan, i.satuanBeli) !== 1) return false;
  return i.isiBeli > 0 && i.isiBeli <= 10 && i.hargaBeli >= 5000;
}

/** Ubah teks angka gaya Indonesia ("1.500", "0,5", "2,25") menjadi angka. */
export function bacaAngka(teks: string): number {
  let t = teks.trim().replace(/\s/g, "");
  if (!t) return 0;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ""); // 1.500 = seribu lima ratus
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

/** Angka untuk ditampilkan di kolom isian: 200.000 / 0,5. Nol tampil kosong supaya langsung bisa diketik. */
export const tampilAngka = (n: number) => (Number.isFinite(n) && n !== 0 ? n.toLocaleString("id-ID", { maximumFractionDigits: 6 }) : "");

/**
 * Teks di kolom isian setelah satu ketukan.
 * - Angka bulat (uang, porsi): titik selalu hanya pemisah ribuan, jadi "15.0000" adalah 150.000 dan
 *   "15.00" (habis menghapus satu angka) adalah 1.500. Titiknya dipasang ulang saat itu juga.
 * - Angka desimal: teks dibiarkan apa adanya selama mengetik ("0," belum selesai).
 */
export function ketikAngka(teks: string, desimal: boolean): { teks: string; nilai: number } {
  if (desimal) {
    const t = teks.replace(/[^\d.,]/g, "");
    return { teks: t, nilai: Math.max(0, bacaAngka(t)) };
  }
  // "15.000,00" berarti 15.000: bagian setelah koma dibuang, bukan disambung
  const d = teks.split(",")[0].replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 12);
  return { teks: d.replace(/\B(?=(\d{3})+$)/g, "."), nilai: Number(d) };
}

/** Letak kursor setelah titik ribuan dipasang ulang: tetap di belakang angka yang sama */
export function letakKursor(teks: string, angkaDiKiri: number) {
  let i = 0;
  for (let n = 0; i < teks.length && n < angkaDiKiri; i++) if (teks[i] !== ".") n++;
  return i;
}

/** Satuan tampilan yang wajar untuk isi kemasan: 1000 gram → kg, 2000 ml → liter. */
export function satuanBeliOtomatis(satuan: string, isi: number): string | undefined {
  if (!(isi >= 1000) || isi % 1000 !== 0) return undefined;
  return satuan === "gram" ? "kg" : satuan === "ml" ? "liter" : undefined;
}

/** Kebalikannya: satuan kg/liter tapi isinya ratusan, mis. "1000 kg" padahal maksudnya 1000 gram. */
export function isiTerlaluBesar(i: { satuan: string; isiBeli: number; satuanBeli?: string }) {
  const f = faktorSatuan(i.satuan, i.satuanBeli);
  return f >= 100 && i.isiBeli / f >= 100;
}
