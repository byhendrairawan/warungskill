// Harga bahan per wilayah: harga bawaan katalog adalah rata-rata Jawa. Wilayah lain diberi faktor
// penyesuaian perkiraan (biaya kirim & rantai pasok), lalu pengguna tetap bisa mengubah per bahan.
import { BAHAN, type Bahan } from "@/data/bahan";
import type { HargaOverride } from "@/lib/hitung";

export type Wilayah = { k: string; nama: string; contoh: string; faktor: number };

export const WILAYAH: Wilayah[] = [
  { k: "jawa", nama: "Jawa", contoh: "Jakarta, Bandung, Semarang, Surabaya", faktor: 1 },
  { k: "bali-ntb", nama: "Bali & NTB", contoh: "Denpasar, Mataram", faktor: 1.06 },
  { k: "sumatera", nama: "Sumatera", contoh: "Medan, Padang, Palembang, Lampung", faktor: 1.05 },
  { k: "kalimantan", nama: "Kalimantan", contoh: "Pontianak, Banjarmasin, Balikpapan", faktor: 1.1 },
  { k: "sulawesi", nama: "Sulawesi", contoh: "Makassar, Manado, Palu", faktor: 1.1 },
  { k: "ntt-maluku", nama: "NTT & Maluku", contoh: "Kupang, Ambon, Ternate", faktor: 1.18 },
  { k: "papua", nama: "Papua", contoh: "Jayapura, Sorong, Merauke", faktor: 1.3 },
];

export const LS_WILAYAH = "ws_wilayah";

/** Tebak wilayah dari nama kota di profil (kata kunci sederhana) */
export function tebakWilayah(kota: string | null | undefined): string | null {
  const k = String(kota ?? "").toLowerCase();
  if (!k.trim()) return null;
  const kunci: [string, RegExp][] = [
    ["papua", /papua|jayapura|sorong|merauke|timika|manokwari|nabire|biak/],
    ["ntt-maluku", /kupang|ambon|ternate|maluku|ntt|flores|labuan bajo|ende|maumere|tual|sumba/],
    ["sulawesi", /makassar|manado|palu|kendari|gorontalo|sulawesi|bitung|mamuju|parepare|bau-?bau/],
    ["kalimantan", /pontianak|banjarmasin|balikpapan|samarinda|palangka|tarakan|kalimantan|banjarbaru|singkawang|bontang|ikn|nusantara/],
    ["bali-ntb", /bali|denpasar|badung|gianyar|mataram|lombok|ntb|bima|sumbawa|tabanan/],
    ["sumatera", /medan|padang|palembang|lampung|pekanbaru|jambi|bengkulu|aceh|batam|riau|sumatera|pangkal|bangka|belitung|binjai|bukittinggi|dumai|tanjung pinang/],
  ];
  for (const [w, re] of kunci) if (re.test(k)) return w;
  return "jawa";
}

const bulat = (n: number) => Math.round(n / 100) * 100;

/** Harga satu bahan setelah faktor wilayah (dibulatkan ke Rp100) */
export const hargaWilayah = (b: Bahan, faktor: number) => (faktor === 1 ? b.hargaBeli : bulat(b.hargaBeli * faktor));

/**
 * Gabungkan: harga wilayah sebagai dasar, lalu harga yang diisi sendiri oleh pengguna selalu menang.
 * Kemasan ikut disesuaikan karena juga dikirim dari Jawa.
 */
export function gabungHarga(faktor: number, milikPengguna: HargaOverride): HargaOverride {
  if (!faktor || faktor === 1) return milikPengguna;
  const ov: HargaOverride = {};
  for (const b of BAHAN) ov[b.key] = { isiBeli: b.isiBeli, hargaBeli: hargaWilayah(b, faktor) };
  return { ...ov, ...milikPengguna };
}

export const faktorWilayah = (k: string | null | undefined) => WILAYAH.find((w) => w.k === k)?.faktor ?? 1;
