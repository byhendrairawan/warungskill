// Menentukan posisi siswa di Jalur Mentor dari centang manual + data yang sudah ada di app.
import { TAHAP, type Otomatis, type TahapMentor, type TugasMentor } from "@/data/jalur-mentor";
import { nilaiRencana, periksaRencana, rencanaTerisi, type Rencana } from "@/lib/rencana";

export type Sinyal = { rencana: Rencana | null; hpp: number; hariJual: number; pengeluaran: number; toko: boolean; stok: number; pelanggan: number };
export const SINYAL_KOSONG: Sinyal = { rencana: null, hpp: 0, hariJual: 0, pengeluaran: 0, toko: false, stok: 0, pelanggan: 0 };
export type Centang = Record<string, boolean>;

/** Sudah jualan nyata sebelum memakai jalur ini: tahap persiapan tidak perlu diulang */
export const HARI_PENJUAL_LAMA = 7;
export const TAHAP_BUKA = TAHAP.findIndex((t) => t.k === "buka");

const CEK: Record<Otomatis, (s: Sinyal, c: Centang) => boolean> = {
  "rencana-menu": (s) => !!s.rencana?.menu.trim(),
  hpp: (s) => s.hpp > 0,
  "harga-aman": (s) => !!s.rencana && rencanaTerisi(s.rencana) && !periksaRencana(s.rencana).some((p) => p.k === "rugi" || p.k === "tipis"),
  "rencana-aman": (s) => !!s.rencana && ["siap", "perbaiki"].includes(nilaiRencana(s.rencana).k),
  nib: (_, c) => !!c["izin-nib-3"],
  toko: (s) => s.toko,
  "jual-1": (s) => s.hariJual >= 1,
  "jual-7": (s) => s.hariJual >= 7,
  "jual-20": (s) => s.hariJual >= 20,
  pengeluaran: (s) => s.pengeluaran > 0,
  stok: (s) => s.stok > 0,
  pelanggan: (s) => s.pelanggan > 0,
};

export const dariData = (t: TugasMentor, s: Sinyal, c: Centang) => !!t.otomatis && CEK[t.otomatis](s, c);
export const tugasSelesai = (t: TugasMentor, s: Sinyal, c: Centang) => !!c[t.k] || dariData(t, s, c);

export type StatusTahap = { tahap: TahapMentor; i: number; selesai: number; jumlah: number; beres: boolean; /** Dilewati karena sudah jualan */ lewat: boolean };

export function statusJalur(s: Sinyal, c: Centang) {
  const penjualLama = s.hariJual >= HARI_PENJUAL_LAMA;
  const tahap: StatusTahap[] = TAHAP.map((t, i) => {
    const beres = t.tugas.every((x) => x.opsional || tugasSelesai(x, s, c));
    return { tahap: t, i, selesai: t.tugas.filter((x) => tugasSelesai(x, s, c)).length, jumlah: t.tugas.length, beres, lewat: !beres && penjualLama && i < TAHAP_BUKA };
  });
  const aktif = tahap.find((t) => !t.beres && !t.lewat) ?? null;
  const berikut = aktif ? aktif.tahap.tugas.filter((x) => !tugasSelesai(x, s, c)).sort((a, b) => Number(!!a.opsional) - Number(!!b.opsional)) : [];
  return { tahap, aktif, berikut, penjualLama };
}
