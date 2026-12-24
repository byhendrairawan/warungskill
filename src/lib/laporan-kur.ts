// Laporan keuangan usaha untuk pengajuan KUR: ringkasan beberapa bulan + perkiraan kemampuan bayar cicilan.
import type { Penjualan } from "@/lib/menu";
import { geserBulan, KATEGORI_KELUAR, type Pengeluaran } from "@/lib/keuangan";

export type Bulanan = { bulan: string; omzet: number; keluar: number; laba: number; porsi: number; hariJualan: number; /** pengeluaran bulan ini tidak dicatat, jadi diisi modal HPP porsi yang terjual */ taksiran?: boolean };

/** Daftar bulan "YYYY-MM" mundur dari bulan akhir, urut lama → baru. */
export const daftarBulan = (akhir: string, n: number) => Array.from({ length: n }, (_, i) => geserBulan(akhir, i - n + 1));

export function ringkasBulanan(jual: Penjualan[], keluar: Pengeluaran[], bulan: string[]): Bulanan[] {
  return bulan.map((b) => {
    const j = jual.filter((r) => r.tanggal.startsWith(b));
    const k = keluar.filter((r) => r.tanggal.startsWith(b));
    const omzet = j.reduce((s, r) => s + r.jumlah * Number(r.harga), 0);
    const dicatat = k.reduce((s, r) => s + Number(r.jumlah), 0);
    // Ada jualan tapi pengeluaran kosong: tanpa taksiran, seluruh omzet terbaca sebagai laba dan plafonnya terlalu tinggi
    const taksiran = omzet > 0 && dicatat === 0;
    const kel = taksiran ? j.reduce((s, r) => s + r.jumlah * Number(r.modal), 0) : dicatat;
    return { bulan: b, omzet, keluar: kel, laba: omzet - kel, porsi: j.reduce((s, r) => s + r.jumlah, 0), hariJualan: new Set(j.filter((r) => r.jumlah > 0).map((r) => r.tanggal)).size, taksiran };
  });
}

export function rekapKeluar(keluar: Pengeluaran[]) {
  return KATEGORI_KELUAR.map(({ k, t }) => ({ k, t, jumlah: keluar.filter((x) => x.kategori === k).reduce((s, x) => s + Number(x.jumlah), 0) })).filter((x) => x.jumlah > 0).sort((a, b) => b.jumlah - a.jumlah);
}

/** Angsuran bulanan (anuitas) untuk pokok, bunga efektif per tahun, dan tenor bulan. */
export function angsuran(pokok: number, bungaTahun: number, tenor: number) {
  const r = bungaTahun / 12;
  if (tenor <= 0) return 0;
  if (r === 0) return pokok / tenor;
  return (pokok * r) / (1 - (1 + r) ** -tenor);
}

/** Pokok pinjaman maksimal dengan angsuran bulanan tertentu. */
export function plafonDariAngsuran(cicilan: number, bungaTahun: number, tenor: number) {
  const r = bungaTahun / 12;
  if (tenor <= 0 || cicilan <= 0) return 0;
  if (r === 0) return cicilan * tenor;
  return (cicilan * (1 - (1 + r) ** -tenor)) / r;
}

export const BUNGA_KUR = 0.06; // KUR Mikro 6% efektif per tahun (2026); keputusan akhir di bank penyalur
export const BATAS_CICILAN = 0.3; // aturan umum: cicilan maks ±30% dari laba bersih bulanan

export function kemampuanBayar(b: Bulanan[], tenor = 24) {
  const aktif = b.filter((x) => x.omzet > 0 || x.keluar > 0);
  const labaRata = aktif.length ? aktif.reduce((s, x) => s + x.laba, 0) / aktif.length : 0;
  const omzetRata = aktif.length ? aktif.reduce((s, x) => s + x.omzet, 0) / aktif.length : 0;
  const cicilanAman = Math.max(0, labaRata * BATAS_CICILAN);
  const plafon = Math.floor(plafonDariAngsuran(cicilanAman, BUNGA_KUR, tenor) / 1_000_000) * 1_000_000;
  // Tren: bandingkan rata-rata separuh akhir dengan separuh awal
  const tengah = Math.floor(aktif.length / 2);
  const awal = aktif.slice(0, tengah), akhir = aktif.slice(tengah);
  const rata = (a: Bulanan[]) => (a.length ? a.reduce((s, x) => s + x.omzet, 0) / a.length : 0);
  const tren = awal.length && rata(awal) ? ((rata(akhir) - rata(awal)) / rata(awal)) * 100 : 0;
  return { bulanAktif: aktif.length, labaRata, omzetRata, cicilanAman, plafon, tenor, tren, bulanRugi: aktif.filter((x) => x.laba < 0).length };
}
