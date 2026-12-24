import { BAHAN_MAP, ALAT_MAP, type Bahan } from "@/data/bahan";
import type { ResepKartu } from "@/data/kategori";

export type HargaOverride = Record<string, { isiBeli: number; hargaBeli: number }>;

export function bahanDenganHarga(key: string, ov?: HargaOverride): Bahan | undefined {
  const base = BAHAN_MAP[key];
  if (!base) return undefined;
  const o = ov?.[key];
  return o ? { ...base, isiBeli: o.isiBeli, hargaBeli: o.hargaBeli } : base;
}

export function biayaPakai(key: string, qty: number, ov?: HargaOverride) {
  const bh = bahanDenganHarga(key, ov);
  if (!bh) return 0;
  return (qty / bh.isiBeli) * bh.hargaBeli;
}

export type HitungResep = {
  biayaBahan: number;
  biayaKemasan: number;
  biayaGas: number;
  totalBatch: number;
  hppPerPorsi: number;
  untungPerPorsi: number;
  marginPersen: number;
  belanja: { key: string; nama: string; pakai: number; satuan: string; beli: number; kemasanBeli: string; harga: number; jenis: string }[];
  totalBelanja: number;
  alat: { key: string; nama: string; harga: number }[];
  totalAlat: number;
};

export function hitungResep(r: ResepKartu, ov?: HargaOverride, hargaJual = r.hargaJual): HitungResep {
  const biayaBahan = r.bahan.reduce((s, [k, q]) => s + biayaPakai(k, q, ov), 0);
  const biayaKemasan = r.kemasan.reduce((s, [k, q]) => s + biayaPakai(k, q, ov), 0);
  const biayaGas = r.gasPerMasak;
  const totalBatch = biayaBahan + biayaKemasan + biayaGas;
  const hppPerPorsi = totalBatch / r.hasil;
  const untungPerPorsi = hargaJual - hppPerPorsi;
  const belanja = [...r.bahan, ...r.kemasan].map(([k, q]) => {
    const bh = bahanDenganHarga(k, ov)!;
    const beli = Math.max(1, Math.ceil(q / bh.isiBeli));
    return { key: k, nama: bh.nama, pakai: q, satuan: bh.satuan, beli, kemasanBeli: bh.kemasanBeli, harga: beli * bh.hargaBeli, jenis: bh.jenis };
  });
  const totalBelanja = belanja.reduce((s, x) => s + x.harga, 0) + biayaGas;
  const alat = r.alat.map((k) => ALAT_MAP[k]).filter(Boolean);
  const totalAlat = alat.reduce((s, a) => s + a.harga, 0);
  return {
    biayaBahan, biayaKemasan, biayaGas, totalBatch, hppPerPorsi, untungPerPorsi,
    marginPersen: hargaJual > 0 ? (untungPerPorsi / hargaJual) * 100 : 0,
    belanja, totalBelanja, alat, totalAlat,
  };
}

/** Bulatkan ke atas ke kelipatan k. Sisa pecahan komputer (30.550 / 0,94 = 32.500,000000004) tidak boleh menambah satu kelipatan. */
export const bulatKeAtas = (n: number, k: number) => Math.ceil(Math.max(0, n) / k - 1e-7) * k || 0;

/** Balik modal: berapa porsi harus laku untuk menutup modal awal */
export function balikModal(modal: number, untungPerPorsi: number) {
  if (untungPerPorsi <= 0) return Infinity;
  return Math.ceil(modal / untungPerPorsi - 1e-9);
}

/** Harga jual saran dari HPP + target margin (% dari harga jual), dibulatkan ke 500 */
export function hargaSaran(hpp: number, marginPersen: number) {
  const m = Math.min(Math.max(marginPersen, 0), 90) / 100;
  const raw = hpp / (1 - m);
  return bulatKeAtas(raw, 500);
}

/** 5000 jadi "Rp5.000", -5000 jadi "−Rp5.000" (minus di depan, dan tidak pernah "Rp-0"). */
export const rupiah = (n: number) => {
  const b = Math.round(n);
  return (b < 0 ? "−" : "") + "Rp" + Math.abs(b).toLocaleString("id-ID");
};
/** Perkiraan untung dalam kalimat: "untung ±Rp5.000" atau "rugi ±Rp5.000", supaya tidak muncul "untung ±−Rp5.000". */
export const untungAtauRugi = (n: number) => `${Math.round(n) < 0 ? "rugi" : "untung"} ±${rupiah(Math.abs(n))}`;

export const angka = (n: number, d = 0) =>
  n.toLocaleString("id-ID", { maximumFractionDigits: d });
