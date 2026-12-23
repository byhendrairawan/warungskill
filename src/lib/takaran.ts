// Takaran per bagian untuk memasak: menyesuaikan angka di awal baris dengan jumlah porsi, dan menghitung waktu menunggu.
import type { Langkah } from "@/data/kategori";

const PECAHAN: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
const ANGKA = String.raw`\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?(?:\s?[½¼¾⅓⅔])?|[½¼¾⅓⅔]`;
const AWAL = new RegExp(String.raw`^(±\s?)?(${ANGKA})(?:(\s?(?:-|–|sampai)\s?)(${ANGKA}))?(?=\s|[a-zA-Z]|$)`);

const PADANAN = new RegExp(String.raw`(\(±\s?)(${ANGKA})(?=\s?(?:siung|butir|sdt|sdm|buah|kuntum|lembar|batang)\b)`, "g");

function baca(t: string): number {
  const s = t.trim();
  const campur = s.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (campur) return Number(campur[1] ?? 0) + Number(campur[2]) / Number(campur[3]);
  const huruf = s.match(/^(\d+)?\s?([½¼¾⅓⅔])$/);
  if (huruf) return Number(huruf[1] ?? 0) + PECAHAN[huruf[2]];
  // "1.000" adalah seribu, "1.5" dan "1,5" satu setengah
  return Number(/^\d{1,3}\.\d{3}$/.test(s) ? s.replace(".", "") : s.replace(",", "."));
}

/** Sendok, siung, dan butir lebih mudah dibaca sebagai pecahan. Gram dan ml dibulatkan. */
function tulis(n: number, gram: boolean): string {
  if (n >= 10) return String(n >= 100 ? Math.round(n / 5) * 5 : Math.round(n));
  if (gram) return String(Math.max(0.1, Math.round(n * 10) / 10)).replace(".", ",");
  const seperempat = Math.max(1, Math.round(n * 4));
  const bulat = Math.floor(seperempat / 4);
  const sisa = ["", "1/4", "1/2", "3/4"][seperempat % 4];
  return [bulat || "", sisa].filter(Boolean).join(" ");
}

/** "250 gram terigu" menjadi "500 gram terigu" untuk faktor 2. Baris tanpa angka di depan tidak diubah. */
export function skalaTakaran(baris: string, faktor: number): string {
  if (Math.abs(faktor - 1) < 1e-9) return baris;
  const m = baris.match(AWAL);
  if (!m) return baris;
  const sisa = baris.slice(m[0].length);
  const gram = /^\s?(gram|gr|g|ml|cc)\b/i.test(sisa);
  const satu = (t: string) => tulis(baca(t) * faktor, gram);
  // Padanan di dalam kurung ikut diubah: "(±5 siung)" untuk 2 kali resep menjadi "(±10 siung)"
  const kurung = sisa.replace(PADANAN, (_, a: string, n: string) => a + tulis(baca(n) * faktor, false));
  return `${m[1] ?? ""}${satu(m[2])}${m[4] ? m[3] + satu(m[4]) : ""}${kurung}`;
}

/** Baris judul bagian, mis. "Sambal:" */
export const judulBagian = (baris: string) => /^[^\d±½¼¾].*:$/.test(baris.trim());

const TUNGGU = /diam|rendam|beku|dingin|kulkas|freezer|istirahat|marinasi|jemur|fermentasi/i;

/** Jam menunggu yang disebut di langkah tetapi belum masuk hitungan durasi resep. 0 kalau tidak ada. */
export function jamTunggu(langkah: Langkah[], durasiMenit: number): number {
  let jam = 0;
  let aktif = 0;
  for (const l of langkah) {
    aktif += l.menit ?? 0;
    if (!TUNGGU.test(l.t) || (l.menit ?? 0) >= 60) continue;
    const m = l.t.match(/(maksimal\s+)?(\d+)(?:\s?(?:-|–|sampai)\s?\d+)?\s?jam/i);
    if (m && !m[1]) jam += Number(m[2]);
    else if (!m && /semalam/i.test(l.t) && !/lebih enak semalam/i.test(l.t)) jam += 8;
  }
  return jam * 60 + aktif > durasiMenit ? jam : 0;
}
