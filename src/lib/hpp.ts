import type { ResepKartu } from "@/data/kategori";
import { bahanDenganHarga, type HargaOverride } from "@/lib/hitung";
import { beratKotor, satuanBeliOtomatis } from "@/lib/satuan";

export type ItemHpp = {
  id: string;
  nama: string;
  jenis: "bahan" | "kemasan" | "lain";
  pakai: number;
  satuan: string;
  /** Selalu dalam satuan dasar (`satuan`), mis. gram, walau pengguna mengetik dalam kg. */
  isiBeli: number;
  hargaBeli: number;
  /** Satuan tampilan kolom isi kemasan (kg, ons, liter, lusin). Kosong = sama dengan `satuan`. */
  satuanBeli?: string;
  /** Persen bagian yang terbuang (kulit, tulang). `pakai` adalah berat bersih. */
  susut?: number;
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
  return (beratKotor(i.pakai, i.susut) / i.isiBeli) * i.hargaBeli;
}

/** Hasil sekali masak berubah: kemasan yang tadinya satu per porsi ikut berubah, yang jumlahnya diatur sendiri tidak. */
export const kemasanIkutPorsi = (items: ItemHpp[], dari: number, jadi: number): ItemHpp[] =>
  dari > 0 && jadi > 0 && dari !== jadi ? items.map((i) => (i.jenis === "kemasan" && i.pakai === dari ? { ...i, pakai: jadi } : i)) : items;

/** Status modal (food cost %) terhadap harga jual. Patokan umum usaha kuliner kecil: modal 30–45% harga jual
 * (HPP di sini sudah termasuk gas, tenaga & kemasan, jadi sedikit di atas patokan restoran 25–35%). */
export function statusModal(hpp: number, jual: number) {
  if (!(jual > 0) || !(hpp > 0)) return null;
  const persen = (hpp / jual) * 100;
  const tingkat = persen <= 45 ? "sehat" : persen <= 60 ? "tipis" : "bahaya";
  return { persen, tingkat } as const;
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
    return { id: uid(), nama: b.nama, jenis: b.jenis, pakai: q, satuan: b.satuan, isiBeli: b.isiBeli, satuanBeli: satuanBeliOtomatis(b.satuan, b.isiBeli), hargaBeli: b.hargaBeli };
  });
  items.push({ id: uid(), nama: "Gas", jenis: "lain", pakai: 1, satuan: "", isiBeli: 1, hargaBeli: r.gasPerMasak });
  return { nama: r.nama, porsi: r.hasil, satuan: r.satuan, items, target_margin: 40, harga_jual: r.hargaJual, modal_alat: 0, dari_resep: r.slug };
}

export const HPP_KOSONG: DataHpp = {
  nama: "",
  porsi: 10,
  satuan: "porsi",
  items: [
    { id: "a", nama: "", jenis: "bahan", pakai: 0, satuan: "gram", isiBeli: 1000, satuanBeli: "kg", hargaBeli: 0 },
    { id: "b", nama: "Gas", jenis: "lain", pakai: 1, satuan: "", isiBeli: 1, hargaBeli: 3000 },
  ],
  target_margin: 40,
  harga_jual: null,
  modal_alat: 0,
  dari_resep: null,
};
