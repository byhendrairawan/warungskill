import { describe, expect, it } from "vitest";
import { bulatAtas, bulatBawah, hargaOjol, hargaPaket, hargaReseller, untungDiOjol } from "@/lib/harga";

describe("pembulatan", () => {
  it("ke kelipatan 500", () => {
    expect(bulatAtas(10001)).toBe(10500);
    expect(bulatAtas(10000)).toBe(10000);
    expect(bulatBawah(10499)).toBe(10000);
    expect(bulatAtas(-5)).toBe(0);
  });
});

describe("harga ojol", () => {
  it("untung tetap sama setelah komisi dipotong", () => {
    const r = hargaOjol({ hpp: 5000, untung: 5000, komisi: 20 });
    expect(r.harga).toBe(12500);
    expect(r.potongan).toBe(2500);
    expect(r.untungBersih).toBeGreaterThanOrEqual(5000);
  });
  it("memperhitungkan biaya tambahan per pesanan", () => {
    const r = hargaOjol({ hpp: 5000, untung: 5000, komisi: 20, biayaTambah: 1000 });
    expect(r.untungBersih).toBeGreaterThanOrEqual(5000);
  });
  it("komisi ekstrem dibatasi agar tidak membagi nol", () => {
    expect(Number.isFinite(hargaOjol({ hpp: 5000, untung: 1000, komisi: 100 }).harga)).toBe(true);
  });
  it("harga biasa di ojol menggerus untung", () => {
    expect(untungDiOjol({ hpp: 5000, harga: 10000, komisi: 20 })).toBe(3000);
  });
});

describe("reseller", () => {
  it("potongan dan pembagian untung", () => {
    const r = hargaReseller({ hpp: 5000, hargaEcer: 10000, diskon: 20 });
    expect(r.harga).toBe(8000);
    expect(r.untungKamu).toBe(3000);
    expect(r.untungReseller).toBe(2000);
    expect(r.diskonMaks).toBe(45);
  });
});

describe("paket", () => {
  it("harga paket di bawah harga normal dan untung dihitung", () => {
    const r = hargaPaket({ hpp: 5000, hargaSatuan: 10000, isi: 3, diskon: 10, biayaKemasan: 1000 });
    expect(r.normal).toBe(30000);
    expect(r.harga).toBe(27000);
    expect(r.untung).toBe(11000);
    expect(r.hemat).toBe(3000);
  });
});
