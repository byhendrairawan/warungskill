import { describe, expect, it } from "vitest";
import { angsuran, daftarBulan, kemampuanBayar, plafonDariAngsuran, rekapKeluar, ringkasBulanan } from "@/lib/laporan-kur";
import type { Penjualan } from "@/lib/menu";
import type { Pengeluaran } from "@/lib/keuangan";

const j = (tanggal: string, jumlah: number, harga: number): Penjualan => ({ id: tanggal + jumlah, menu_id: "m", nama_menu: "Risol", tanggal, jumlah, harga, modal: 2000 });
const k = (tanggal: string, jumlah: number, kategori: Pengeluaran["kategori"] = "bahan"): Pengeluaran => ({ id: tanggal + jumlah, tanggal, kategori, keterangan: null, jumlah });

describe("laporan KUR", () => {
  it("daftar bulan mundur melewati tahun", () => {
    expect(daftarBulan("2027-02", 4)).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });
  it("ringkasan per bulan", () => {
    const b = ringkasBulanan([j("2026-11-02", 100, 5000), j("2026-11-03", 50, 5000), j("2026-12-01", 200, 5000)], [k("2026-11-05", 300000), k("2026-12-05", 500000, "gas")], ["2026-11", "2026-12"]);
    expect(b[0]).toMatchObject({ bulan: "2026-11", omzet: 750000, keluar: 300000, laba: 450000, porsi: 150, hariJualan: 2 });
    expect(b[1].laba).toBe(500000);
  });
  it("rekap pengeluaran per kategori", () => {
    expect(rekapKeluar([k("2026-11-01", 100), k("2026-11-02", 300, "gas")]).map((x) => x.k)).toEqual(["gas", "bahan"]);
  });
  it("angsuran anuitas & kebalikannya konsisten", () => {
    const a = angsuran(10_000_000, 0.06, 12);
    expect(Math.round(a)).toBe(860664);
    expect(plafonDariAngsuran(a, 0.06, 12)).toBeCloseTo(10_000_000, 0);
    expect(angsuran(1200, 0, 12)).toBe(100);
  });
  it("kemampuan bayar 30% laba rata-rata, abaikan bulan kosong", () => {
    const kb = kemampuanBayar([
      { bulan: "a", omzet: 0, keluar: 0, laba: 0, porsi: 0, hariJualan: 0 },
      { bulan: "b", omzet: 10_000_000, keluar: 6_000_000, laba: 4_000_000, porsi: 1, hariJualan: 1 },
      { bulan: "c", omzet: 12_000_000, keluar: 6_000_000, laba: 6_000_000, porsi: 1, hariJualan: 1 },
    ], 24);
    expect(kb.bulanAktif).toBe(2);
    expect(kb.labaRata).toBe(5_000_000);
    expect(kb.cicilanAman).toBe(1_500_000);
    expect(kb.plafon % 1_000_000).toBe(0);
    expect(angsuran(kb.plafon, 0.06, 24)).toBeLessThanOrEqual(1_500_000);
    expect(Math.round(kb.tren)).toBe(20);
  });
  it("tanpa laba tidak menyarankan pinjaman", () => {
    expect(kemampuanBayar([{ bulan: "a", omzet: 1, keluar: 5, laba: -4, porsi: 1, hariJualan: 1 }]).plafon).toBe(0);
  });
});
