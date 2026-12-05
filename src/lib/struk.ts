// Baca teks struk belanja (diketik/ditempel, atau hasil salin teks dari foto di HP) lalu cocokkan ke katalog bahan.
import type { Bahan } from "@/data/bahan";

export type BarisStruk = { teks: string; harga: number; qty: number; isi: number | null; satuan: string | null };
export type CocokStruk = BarisStruk & { bahan: Bahan | null; hargaPerKemasan: number | null };

const angka = (s: string) => Number(s.replace(/[.,](?=\d{3}\b)/g, "").replace(",", "."));

/** Pecah teks struk menjadi baris berisi nama + harga. Baris tanpa harga (judul toko, tanggal) dilewati. */
export function bacaStruk(teks: string): BarisStruk[] {
  const hasil: BarisStruk[] = [];
  for (const mentah of teks.split(/\r?\n/)) {
    const l = mentah.trim();
    if (!l || /total|subtotal|tunai|kembali|bayar|diskon|ppn|pajak|kartu|debit|qris|terima kasih|npwp|kasir/i.test(l)) continue;
    // Harga = angka terakhir di baris (boleh pakai Rp dan titik ribuan)
    const m = l.match(/(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d{3,})\s*$/i);
    if (!m) continue;
    const harga = angka(m[1]);
    if (!(harga >= 100) || harga > 10_000_000) continue;
    let nama = l.slice(0, m.index).trim();
    // Jumlah beli: "2 x", "2x", "x2" di awal/akhir nama
    let qty = 1;
    const q = nama.match(/(?:^|\s)(\d{1,3})\s*[x×]\s*(?:@?\s*(?:rp\.?\s*)?[\d.,]+)?\s*$/i) || nama.match(/^(\d{1,3})\s*[x×]\s+/i);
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

const SINONIM: Record<string, string[]> = {
  terigu: ["terigu", "segitiga biru", "tepung serbaguna"],
  "terigu-protein-tinggi": ["cakra", "protein tinggi"],
  tapioka: ["tapioka", "aci", "kanji"],
  minyak: ["minyak goreng", "minyak", "bimoli", "sunco", "filma", "sania", "tropical"],
  "gula-pasir": ["gula pasir", "gulaku", "gula"],
  telur: ["telur", "telor"],
  "kental-manis": ["kental manis", "skm", "frisian", "indomilk kental"],
  margarin: ["margarin", "blue band", "blueband", "palmia", "forvita"],
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

/** Cari bahan katalog yang paling cocok dengan nama di struk */
export function cocokkanBahan(nama: string, katalog: Bahan[]): Bahan | null {
  const n = norm(nama);
  for (const [key, kata] of Object.entries(SINONIM)) {
    if (kata.some((k) => n.includes(k))) {
      const b = katalog.find((x) => x.key === key);
      if (b) return b;
    }
  }
  let terbaik: { b: Bahan; skor: number } | null = null;
  const kataStruk = new Set(n.split(" ").filter((k) => k.length >= 3));
  for (const b of katalog) {
    const kataB = norm(b.nama).split(" ").filter((k) => k.length >= 3 && !["tepung", "bubuk", "cair"].includes(k));
    if (!kataB.length) continue;
    const kena = kataB.filter((k) => kataStruk.has(k) || [...kataStruk].some((s) => s.startsWith(k) || k.startsWith(s))).length;
    const skor = kena / kataB.length;
    if (kena && (!terbaik || skor > terbaik.skor)) terbaik = { b, skor };
  }
  return terbaik && terbaik.skor >= 0.5 ? terbaik.b : null;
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
