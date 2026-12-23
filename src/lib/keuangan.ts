// Laporan keuangan bulanan dari catatan jualan & pengeluaran.
import type { Penjualan } from "@/lib/menu";

export const KATEGORI_KELUAR = [
  { k: "bahan", t: "Bahan baku" },
  { k: "kemasan", t: "Kemasan" },
  { k: "gas", t: "Gas & listrik" },
  { k: "sewa", t: "Sewa tempat" },
  { k: "transport", t: "Bensin & ongkir" },
  { k: "gaji", t: "Upah / gaji" },
  { k: "promosi", t: "Promosi" },
  { k: "alat", t: "Alat" },
  { k: "lain", t: "Lainnya" },
] as const;
export type KategoriKeluar = (typeof KATEGORI_KELUAR)[number]["k"];
export const namaKategori = (k: string) => KATEGORI_KELUAR.find((x) => x.k === k)?.t ?? "Lainnya";

export type Pengeluaran = {
  id: string;
  tanggal: string;
  kategori: KategoriKeluar;
  keterangan: string | null;
  jumlah: number;
};

/** "2026-12" → tanggal awal & akhir bulan (format YYYY-MM-DD) */
export function rentangBulan(bulan: string) {
  const [y, m] = bulan.split("-").map(Number);
  const akhir = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { awal: `${bulan}-01`, akhir: `${bulan}-${String(akhir).padStart(2, "0")}`, jumlahHari: akhir };
}

/** Geser bulan "YYYY-MM" sebanyak n (boleh negatif) */
export function geserBulan(bulan: string, n: number) {
  const [y, m] = bulan.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export const labelBulan = (bulan: string) =>
  new Date(`${bulan}-01T00:00:00`).toLocaleDateString("id-ID", { month: "long", year: "numeric" });

export function laporan(jual: Penjualan[], keluar: Pengeluaran[]) {
  const omzet = jual.reduce((s, r) => s + r.jumlah * Number(r.harga), 0);
  const modalHpp = jual.reduce((s, r) => s + r.jumlah * Number(r.modal), 0);
  const totalKeluar = keluar.reduce((s, r) => s + Number(r.jumlah), 0);
  const terjual = jual.reduce((s, r) => s + r.jumlah, 0);

  const perKategori = KATEGORI_KELUAR.map(({ k, t }) => ({
    k, t, jumlah: keluar.filter((x) => x.kategori === k).reduce((s, x) => s + Number(x.jumlah), 0),
  })).filter((x) => x.jumlah > 0).sort((a, b) => b.jumlah - a.jumlah);

  const peta = new Map<string, { nama: string; qty: number; omzet: number; untung: number }>();
  for (const r of jual) {
    const m = peta.get(r.nama_menu) ?? { nama: r.nama_menu, qty: 0, omzet: 0, untung: 0 };
    m.qty += r.jumlah;
    m.omzet += r.jumlah * Number(r.harga);
    m.untung += r.jumlah * (Number(r.harga) - Number(r.modal));
    peta.set(r.nama_menu, m);
  }
  const perMenu = [...peta.values()].sort((a, b) => b.omzet - a.omzet);

  const hariJualan = new Set(jual.filter((r) => r.jumlah > 0).map((r) => r.tanggal)).size;

  return {
    omzet,
    modalHpp,
    /** Perkiraan untung dari HPP tiap menu (sebelum biaya lain) */
    untungHpp: omzet - modalHpp,
    totalKeluar,
    /** Untung nyata: uang masuk dikurangi semua uang keluar yang dicatat */
    untungBersih: omzet - totalKeluar,
    terjual,
    hariJualan,
    rataHarian: hariJualan ? omzet / hariJualan : 0,
    perKategori,
    perMenu,
  };
}

/** CSV sederhana untuk dibuka di Excel / Google Sheets */
export function csvLaporan(jual: Penjualan[], keluar: Pengeluaran[]) {
  const sel = (v: string | number) => {
    const s = String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const baris: (string | number)[][] = [["Tanggal", "Jenis", "Keterangan", "Jumlah", "Uang masuk", "Uang keluar"]];
  const semua = [
    ...jual.map((r) => ({ t: r.tanggal, row: [r.tanggal, "Jualan", r.nama_menu, r.jumlah, r.jumlah * Number(r.harga), 0] })),
    ...keluar.map((r) => ({ t: r.tanggal, row: [r.tanggal, namaKategori(r.kategori), r.keterangan ?? "", 1, 0, Number(r.jumlah)] })),
  ].sort((a, b) => a.t.localeCompare(b.t));
  for (const x of semua) baris.push(x.row);
  return "﻿" + baris.map((r) => r.map(sel).join(",")).join("\n");
}

export type TitikHari = { tanggal: string; omzet: number; untung: number };
type BarisJual = Pick<Penjualan, "tanggal" | "jumlah" | "harga" | "modal">;

/** Uang masuk & untung (dari HPP) tiap tanggal dalam satu bulan; hari tanpa jualan bernilai 0 */
export function perHari(jual: BarisJual[], bulan: string): TitikHari[] {
  const { jumlahHari } = rentangBulan(bulan);
  const d: TitikHari[] = Array.from({ length: jumlahHari }, (_, i) => ({ tanggal: `${bulan}-${String(i + 1).padStart(2, "0")}`, omzet: 0, untung: 0 }));
  for (const r of jual) {
    const t = r.tanggal.startsWith(bulan) ? d[Number(r.tanggal.slice(8, 10)) - 1] : undefined;
    if (!t) continue;
    t.omzet += r.jumlah * Number(r.harga);
    t.untung += r.jumlah * (Number(r.harga) - Number(r.modal));
  }
  return d;
}

/**
 * Bandingkan uang masuk dengan bulan sebelumnya. Bulan yang masih berjalan dibandingkan dengan tanggal yang
 * sama di bulan lalu, supaya tanggal 5 tidak terlihat "turun 80%". null = bulan lalu belum ada catatan.
 */
export function bandingBulanLalu(omzet: number, lalu: BarisJual[], bulan: string, hariIni: string) {
  const berjalan = hariIni.slice(0, 7) === bulan;
  const sampai = berjalan ? Number(hariIni.slice(8, 10)) : 31;
  const dulu = lalu.filter((r) => Number(r.tanggal.slice(8, 10)) <= sampai).reduce((s, r) => s + r.jumlah * Number(r.harga), 0);
  if (dulu <= 0) return null;
  return { dulu, persen: Math.round(((omzet - dulu) / dulu) * 100), sampai: berjalan ? sampai : null };
}
