// Baca teks struk belanja (diketik/ditempel, atau hasil salin teks dari foto di HP) lalu cocokkan ke katalog bahan.
import type { Bahan } from "@/data/bahan";

export type BarisStruk = { teks: string; harga: number; qty: number; isi: number | null; satuan: string | null };
export type CocokStruk = BarisStruk & { bahan: Bahan | null; hargaPerKemasan: number | null };

const angka = (s: string) => Number(s.replace(/[.,](?=\d{3}\b)/g, "").replace(",", "."));

/** Pecah teks struk menjadi baris berisi nama + harga. Baris tanpa harga (judul toko, tanggal) dilewati. */
export function bacaStruk(teks: string): BarisStruk[] {
  const hasil: BarisStruk[] = [];
  for (const mentah of teks.split(/\r?\n/)) {
    const l = mentah.trim().replace(/(\d{3})[.,]00$/, "$1"); // 14.500,00
    // Kata utuh saja, supaya nama barang yang kebetulan memuat potongan kata itu tidak ikut dilewati
    if (!l || /\b(sub ?total|total|tunai|kembali(an)?|(di|pem)?bayar(an)?|diskon|ppn|pajak|kartu|debit|qris|terima kasih|npwp|kasir)\b/i.test(l)) continue;
    // Harga = angka terakhir di baris (boleh pakai Rp dan titik ribuan)
    const m = l.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{3,})\s*$/i);
    if (!m) continue;
    const harga = angka(m[1]);
    if (!(harga >= 100) || harga > 10_000_000) continue;
    let nama = l.slice(0, m.index).trim();
    // Jumlah beli: "2 x", "2x", "x2" di awal/akhir nama
    let qty = 1;
    const q = nama.match(/(?:^|\s)(\d{1,3})\s*[x×]\s*(?:@?\s*(?:rp\.?\s*)?[\d.,]+)?\s*$/i) || nama.match(/^(\d{1,3})\s*[x×]\s+/i);
    const belakang = q ? null : nama.match(/\s[x×]\s*(\d{1,3})\s*$/i);
    if (belakang) {
      qty = Math.max(1, Number(belakang[1]));
      nama = nama.slice(0, belakang.index).trim();
    }
    if (q) {
      qty = Math.max(1, Number(q[1]));
      nama = nama.replace(q[0], " ").trim();
    }
    // Isi kemasan: 1kg, 500 gr, 1 liter, 250ml
    let isi: number | null = null;
    let satuan: string | null = null;
    const u = nama.match(/(\d+\/\d+|\d+(?:[.,]\d+)?)\s*(kg|kilo|gr|gram|g|l|ltr|liter|ml)\b/i);
    if (u) {
      const [a, b] = u[1].split("/");
      const n = b ? Number(a) / Number(b) : Number(u[1].replace(",", "."));
      const s = u[2].toLowerCase();
      if (/^(kg|kilo)$/.test(s)) { isi = n * 1000; satuan = "gram"; }
      else if (/^(gr|gram|g)$/.test(s)) { isi = n; satuan = "gram"; }
      else if (/^(l|ltr|liter)$/.test(s)) { isi = n * 1000; satuan = "ml"; }
      else { isi = n; satuan = "ml"; }
    }
    nama = nama.replace(/[^\p{L}\p{N}\s/&-]/gu, " ").replace(/\s+/g, " ").trim();
    if (nama.length < 3 || !/\p{L}{2}/u.test(nama)) continue;
    hasil.push({ teks: nama, harga: harga / qty, qty, isi, satuan });
  }
  return hasil;
}

/** Merek dan sebutan yang pasti maksudnya. Yang lebih khusus ditulis lebih dulu. */
const KHUSUS: [kata: string, key: string][] = [
  ["cakra", "terigu-protein-tinggi"], ["protein tinggi", "terigu-protein-tinggi"], ["protein rendah", "terigu-protein-rendah"], ["kunci biru", "terigu-protein-rendah"],
  ["segitiga biru", "terigu"], ["tepung serbaguna", "terigu"],
  ["kanji", "tapioka"], ["aci", "tapioka"], ["sagu tani", "tapioka"],
  ["gula aren cair", "gula-aren-cair"], ["gula merah", "gula-merah"], ["gula jawa", "gula-merah"], ["gula aren", "gula-merah"], ["gula halus", "gula-halus"], ["gulaku", "gula-pasir"],
  ["bimoli", "minyak"], ["sunco", "minyak"], ["filma", "minyak"], ["sania", "minyak"], ["tropical", "minyak"], ["minyakita", "minyak"],
  ["kental manis", "skm"], ["skm", "skm"], ["frisian flag", "skm"],
  ["blue band", "margarin"], ["blueband", "margarin"], ["palmia", "margarin"], ["forvita", "margarin"],
];
/** Nama umum: dipakai hanya bila tidak ada bahan lain yang namanya cocok penuh ("minyak wijen", "telur asin") */
const UMUM: [kata: string, key: string][] = [["terigu", "terigu"], ["minyak", "minyak"], ["gula", "gula-pasir"], ["telur", "telur"], ["telor", "telur"], ["ayam", "ayam-potong"]];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

/** Cari bahan katalog yang paling cocok dengan nama di struk */
export function cocokkanBahan(nama: string, katalog: Bahan[]): Bahan | null {
  const n = ` ${norm(nama)} `;
  const dariDaftar = (d: [string, string][]) => {
    for (const [kata, key] of d) {
      const b = n.includes(` ${kata} `) && katalog.find((x) => x.key === key);
      if (b) return b;
    }
    return null;
  };
  const khusus = dariDaftar(KHUSUS);
  if (khusus) return khusus;
  const kataStruk = n.trim().split(" ").filter((k) => k.length >= 3);
  // Singkatan di struk ("mayo", "margar") boleh; kata yang jauh lebih panjang ("krimer" untuk "krim") tidak
  const sama = (k: string, s: string) => k === s || (s.length >= 4 && k.startsWith(s)) || (k.length >= 3 && s.startsWith(k) && k.length / s.length >= 0.7);
  let terbaik: { b: Bahan; skor: number; kena: number } | null = null;
  for (const b of katalog) {
    // Keterangan dalam kurung dan kata yang berulang ("Gula merah / gula jawa") tidak ikut dinilai
    const kataB = [...new Set(norm(b.nama.replace(/\(.*?\)/g, " ")).split(" "))].filter((k) => k.length >= 3 && !["tepung", "bubuk", "cair"].includes(k));
    if (!kataB.length) continue;
    const kena = kataB.filter((k) => kataStruk.some((s) => sama(k, s))).length;
    const skor = kena / kataB.length;
    // Seri: nama yang lebih banyak katanya cocok lebih tepat
    if (kena && (!terbaik || skor > terbaik.skor || (skor === terbaik.skor && kena > terbaik.kena))) terbaik = { b, skor, kena };
  }
  if (terbaik && (terbaik.skor === 1 || (terbaik.skor >= 0.5 && terbaik.kena >= 2))) return terbaik.b;
  return dariDaftar(UMUM) ?? (terbaik && terbaik.skor >= 0.5 ? terbaik.b : null);
}

/** Harga untuk ukuran kemasan katalog. Bila ukuran di struk diketahui & satuannya sama, harga dihitung per isi. */
export function hargaUntukKatalog(baris: BarisStruk, b: Bahan): number {
  if (baris.isi && baris.satuan === b.satuan && baris.isi > 0) return Math.round(((baris.harga / baris.isi) * b.isiBeli) / 100) * 100;
  return Math.round(baris.harga / 100) * 100;
}

export function cocokkanStruk(teks: string, katalog: Bahan[]): CocokStruk[] {
  return bacaStruk(teks).map((x) => {
    const bahan = cocokkanBahan(x.teks, katalog);
    return { ...x, bahan, hargaPerKemasan: bahan ? hargaUntukKatalog(x, bahan) : null };
  });
}
