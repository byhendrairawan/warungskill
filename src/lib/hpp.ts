import type { ResepKartu } from "@/data/kategori";
import { bahanDenganHarga, type HargaOverride } from "@/lib/hitung";

export type ItemHpp = {
  id: string;
  nama: string;
  jenis: "bahan" | "kemasan" | "lain";
  pakai: number;
  satuan: string;
  isiBeli: number;
  hargaBeli: number;
};

export type DataHpp = {
  id?: string;
  nama: string;
  porsi: number;
  satuan: string;
  items: ItemHpp[];
  target_margin: number;
  harga_jual: number | null;
  modal_alat: number;
  dari_resep: string | null;
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export function biayaItem(i: ItemHpp) {
  if (i.jenis === "lain") return i.hargaBeli;
  if (!i.isiBeli) return 0;
  return (i.pakai / i.isiBeli) * i.hargaBeli;
}

export function hitungHpp(d: DataHpp) {
  const total = d.items.reduce((s, i) => s + biayaItem(i), 0);
  const perJenis = (j: ItemHpp["jenis"]) => d.items.filter((i) => i.jenis === j).reduce((s, i) => s + biayaItem(i), 0);
  const hpp = d.porsi > 0 ? total / d.porsi : 0;
  return { total, bahan: perJenis("bahan"), kemasan: perJenis("kemasan"), lain: perJenis("lain"), hpp };
}

export function dariResep(r: ResepKartu | null | undefined, ov: HargaOverride): DataHpp | null {
  if (!r) return null;
  const items: ItemHpp[] = [...r.bahan, ...r.kemasan].map(([k, q]) => {
    const b = bahanDenganHarga(k, ov)!;
    return { id: uid(), nama: b.nama, jenis: b.jenis, pakai: q, satuan: b.satuan, isiBeli: b.isiBeli, hargaBeli: b.hargaBeli };
  });
  items.push({ id: uid(), nama: "Gas", jenis: "lain", pakai: 1, satuan: "", isiBeli: 1, hargaBeli: r.gasPerMasak });
  return { nama: r.nama, porsi: r.hasil, satuan: r.satuan, items, target_margin: 40, harga_jual: r.hargaJual, modal_alat: 0, dari_resep: r.slug };
}

export const HPP_KOSONG: DataHpp = {
  nama: "",
  porsi: 10,
  satuan: "porsi",
  items: [
    { id: "a", nama: "", jenis: "bahan", pakai: 0, satuan: "gram", isiBeli: 1000, hargaBeli: 0 },
    { id: "b", nama: "Gas", jenis: "lain", pakai: 1, satuan: "", isiBeli: 1, hargaBeli: 3000 },
  ],
  target_margin: 40,
  harga_jual: null,
  modal_alat: 0,
  dari_resep: null,
};
