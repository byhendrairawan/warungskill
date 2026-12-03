import { describe, expect, it } from "vitest";
import { csvLaporan, geserBulan, laporan, rentangBulan, type Pengeluaran } from "@/lib/keuangan";
import type { Penjualan } from "@/lib/menu";

const j = (tanggal: string, nama_menu: string, jumlah: number, harga: number, modal: number): Penjualan => ({ id: Math.random().toString(), menu_id: null, nama_menu, tanggal, jumlah, harga, modal });
const k = (tanggal: string, kategori: Pengeluaran["kategori"], jumlah: number, keterangan: string | null = null): Pengeluaran => ({ id: Math.random().toString(), tanggal, kategori, jumlah, keterangan });

describe("bulan", () => {
  it("rentang termasuk tahun kabisat", () => {
    expect(rentangBulan("2028-02")).toEqual({ awal: "2028-02-01", akhir: "2028-02-29", jumlahHari: 29 });
    expect(rentangBulan("2026-12").akhir).toBe("2026-12-31");
  });
  it("geser lintas tahun", () => {
    expect(geserBulan("2026-12", 1)).toBe("2027-01");
    expect(geserBulan("2026-01", -1)).toBe("2025-12");
  });
});

describe("laporan", () => {
  const jual = [j("2026-12-01", "Risol", 10, 5000, 2500), j("2026-12-02", "Risol", 5, 5000, 2500), j("2026-12-02", "Es teh", 20, 3000, 1000)];
  const keluar = [k("2026-12-01", "bahan", 40000), k("2026-12-01", "gas", 25000), k("2026-12-03", "bahan", 10000)];
  const r = laporan(jual, keluar);
  it("angka utama", () => {
    expect(r.omzet).toBe(135000);
    expect(r.untungHpp).toBe(135000 - 57500);
    expect(r.totalKeluar).toBe(75000);
    expect(r.untungBersih).toBe(60000);
    expect(r.terjual).toBe(35);
    expect(r.hariJualan).toBe(2);
    expect(r.rataHarian).toBe(67500);
  });
  it("urutan kategori & menu", () => {
    expect(r.perKategori[0]).toMatchObject({ k: "bahan", jumlah: 50000 });
    expect(r.perMenu[0]).toMatchObject({ nama: "Risol", qty: 15, omzet: 75000 });
  });
  it("kosong tidak error", () => {
    expect(laporan([], []).rataHarian).toBe(0);
  });
  it("csv aman untuk koma & kutip", () => {
    const csv = csvLaporan(jual, [k("2026-12-01", "lain", 5000, 'beli "plastik", karet')]);
    expect(csv).toContain('"beli ""plastik"", karet"');
    expect(csv.split("\n")).toHaveLength(5);
  });
});
