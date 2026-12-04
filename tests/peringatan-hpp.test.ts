import { describe, expect, it } from "vitest";
import { BAHAN_MAP } from "@/data/bahan";
import { RESEP } from "@/data/resep";
import { dariResep, hitungHpp, type DataHpp } from "@/lib/hpp";
import { cekHargaBerubah, perbaruiHarga, perluPerhatian } from "@/lib/peringatan-hpp";

const r = RESEP.find((x) => x.slug === "cireng-isi-ayam-pedas")!;
const awal = dariResep(r, {})!;
awal.harga_jual = 2000;

describe("peringatan HPP", () => {
  it("tidak ada peringatan bila harga sama", () => {
    const c = cekHargaBerubah(awal, {});
    expect(c.berubah).toEqual([]);
    expect(c.selisih).toBe(0);
    expect(perluPerhatian(c)).toBe(false);
  });

  it("mendeteksi kenaikan harga bahan dan menghitung HPP baru", () => {
    const t = BAHAN_MAP["tapioka"];
    const ov = { tapioka: { isiBeli: t.isiBeli, hargaBeli: t.hargaBeli * 1.5 } };
    const c = cekHargaBerubah(awal, ov);
    expect(c.berubah.map((b) => b.key)).toEqual(["tapioka"]);
    expect(Math.round(c.berubah[0].persen)).toBe(50);
    // tapioka dipakai 500 g dari kemasan 500 g → batch naik setengah harga kemasan
    const naikBatch = t.hargaBeli * 0.5;
    expect(c.selisih).toBeCloseTo(naikBatch / awal.porsi, 5);
    expect(c.hppBaru).toBeCloseTo(hitungHpp(perbaruiHarga(awal, ov)).hpp, 5);
    expect(c.untungBaru).toBeLessThan(c.untungLama);
    expect(perluPerhatian(c)).toBe(true);
    expect(c.jualTetapUntung % 500).toBe(0);
    expect(c.jualTetapUntung).toBeGreaterThanOrEqual(2000 + c.selisih);
  });

  it("menyetarakan isi kemasan yang berbeda", () => {
    const t = BAHAN_MAP["tapioka"];
    // Pengguna sekarang beli 1 kg dengan harga per gram yang sama → tidak dianggap berubah
    const c = cekHargaBerubah(awal, { tapioka: { isiBeli: t.isiBeli * 2, hargaBeli: t.hargaBeli * 2 } });
    expect(c.berubah).toEqual([]);
  });

  it("melewati bahan buatan sendiri dan biaya lain", () => {
    const d: DataHpp = { ...awal, items: [...awal.items, { id: "x", nama: "Bumbu rahasia", jenis: "bahan", pakai: 10, satuan: "gram", isiBeli: 100, hargaBeli: 5000 }] };
    const c = cekHargaBerubah(d, { tapioka: { isiBeli: 500, hargaBeli: 1 } });
    expect(c.berubah.map((b) => b.nama)).toEqual([BAHAN_MAP["tapioka"].nama]);
    expect(perbaruiHarga(d, {}).items.find((i) => i.id === "x")!.hargaBeli).toBe(5000);
  });

  it("harga turun tidak dianggap perlu perhatian", () => {
    const c = cekHargaBerubah(awal, { tapioka: { isiBeli: 500, hargaBeli: 4000 } });
    expect(c.selisih).toBeLessThan(0);
    expect(perluPerhatian(c)).toBe(false);
  });
});
