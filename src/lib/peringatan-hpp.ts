// Peringatan HPP: membandingkan harga bahan yang tersimpan di hitungan HPP dengan harga bahan terbaru
// (harga pasar yang diubah pengguna di halaman Harga Bahan, atau harga bawaan katalog yang diperbarui).
import { BAHAN } from "@/data/bahan";
import { bahanDenganHarga, bulatKeAtas, type HargaOverride } from "@/lib/hitung";
import { hitungHpp, type DataHpp, type ItemHpp } from "@/lib/hpp";

const KATALOG = new Map(BAHAN.map((b) => [b.nama.trim().toLowerCase(), b.key]));

/** Perubahan di bawah 0,5% diabaikan (pembulatan). */
const AMBANG = 0.005;

export type BahanBerubah = {
  id: string;
  nama: string;
  key: string;
  hargaLama: number; // per kemasan beli yang tersimpan
  hargaBaru: number; // per kemasan beli yang sama (disetarakan)
  isiBeli: number;
  persen: number;
};

/** Harga terbaru untuk satu baris HPP, disetarakan ke isi beli baris tsb. null bila bukan bahan katalog. */
function hargaTerbaru(i: ItemHpp, ov: HargaOverride) {
  if (i.jenis === "lain" || !i.isiBeli) return null;
  const key = KATALOG.get(i.nama.trim().toLowerCase());
  if (!key) return null;
  const b = bahanDenganHarga(key, ov)!;
  if (b.satuan !== i.satuan || !b.isiBeli) return null;
  return { key, harga: (b.hargaBeli / b.isiBeli) * i.isiBeli };
}

export function cekHargaBerubah(d: DataHpp, ov: HargaOverride) {
  const berubah: BahanBerubah[] = [];
  for (const i of d.items) {
    const t = hargaTerbaru(i, ov);
    if (!t || !i.hargaBeli) continue;
    const persen = (t.harga - i.hargaBeli) / i.hargaBeli;
    if (Math.abs(persen) >= AMBANG) berubah.push({ id: i.id, nama: i.nama, key: t.key, hargaLama: i.hargaBeli, hargaBaru: Math.round(t.harga), isiBeli: i.isiBeli, persen: persen * 100 });
  }
  const lama = hitungHpp(d).hpp;
  const baruD = berubah.length ? perbaruiHarga(d, ov) : d;
  const baru = hitungHpp(baruD).hpp;
  const jual = d.harga_jual ?? 0;
  const selisih = baru - lama;
  return {
    berubah,
    hppLama: lama,
    hppBaru: baru,
    selisih,
    persen: lama ? (selisih / lama) * 100 : 0,
    untungLama: jual - lama,
    untungBaru: jual - baru,
    /** Harga jual supaya untung per porsi (Rupiah) tetap sama */
    jualTetapUntung: jual ? bulat500(jual + selisih) : 0,
    /** Harga jual supaya persentase margin tetap sama */
    jualTetapMargin: jual && lama ? bulat500(jual * (baru / lama)) : 0,
  };
}

export type CekHpp = ReturnType<typeof cekHargaBerubah>;

/** Salinan hitungan dengan harga bahan katalog terbaru. */
export function perbaruiHarga(d: DataHpp, ov: HargaOverride): DataHpp {
  return {
    ...d,
    items: d.items.map((i) => {
      const t = hargaTerbaru(i, ov);
      return t ? { ...i, hargaBeli: Math.round(t.harga) } : i;
    }),
  };
}

/** Naik di atas 0 Rupiah per porsi = perlu perhatian; turun cukup diinformasikan. */
export const perluPerhatian = (c: CekHpp) => c.berubah.length > 0 && c.selisih >= 1;

const bulat500 = (n: number) => bulatKeAtas(n, 500);
