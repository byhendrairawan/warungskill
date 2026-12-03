import { describe, it, expect } from "vitest";
import { angkaHarga, hargaTampil, persenHemat, ukuranMuat, tulisOtomatis, buatCaption, TUJUAN, FORMAT } from "@/lib/promosi";

describe("angkaHarga", () => {
  it("membaca berbagai cara tulis harga", () => {
    expect(angkaHarga("Rp15.000")).toBe(15000);
    expect(angkaHarga("15000")).toBe(15000);
    expect(angkaHarga("15rb")).toBe(15000);
    expect(angkaHarga("12,5k")).toBe(12500);
    expect(angkaHarga("Rp 1.250.000")).toBe(1250000);
    expect(angkaHarga("gratis")).toBeNull();
  });
});

describe("hargaTampil", () => {
  it("memisah Rp dan angka, teks bebas dibiarkan", () => {
    expect(hargaTampil("5000")).toEqual({ depan: "Rp", angka: "5.000" });
    expect(hargaTampil("Gratis")).toEqual({ depan: "", angka: "Gratis" });
    expect(hargaTampil("  ")).toBeNull();
  });
});

describe("persenHemat", () => {
  it("menghitung diskon dan menolak harga coret yang lebih murah", () => {
    expect(persenHemat("20000", "15000")).toBe(25);
    expect(persenHemat("15000", "20000")).toBeNull();
    expect(persenHemat("", "15000")).toBeNull();
  });
});

describe("ukuranMuat", () => {
  it("teks pendek memakai ukuran maksimum, teks panjang mengecil", () => {
    expect(ukuranMuat("Risol", 900, 128, 56, 3)).toBe(128);
    const panjang = ukuranMuat("Nasi Bakar Ayam Kemangi Sambal Matah Spesial Pedas", 900, 128, 56, 3);
    expect(panjang).toBeLessThan(128);
    expect(panjang).toBeGreaterThanOrEqual(56);
  });
  it("kata yang sangat panjang tetap muat satu baris", () => {
    const s = ukuranMuat("Supercalifragilistik", 600, 200, 20, 3);
    expect(Math.floor(600 / (s * 0.56))).toBeGreaterThanOrEqual(20);
  });
});

describe("tulisOtomatis", () => {
  it("mengisi semua kolom untuk setiap tujuan tanpa placeholder tersisa", () => {
    for (const t of TUJUAN) {
      for (let v = 0; v < 6; v++) {
        const r = tulisOtomatis(t.k, { menu: "Risol Mayo", usaha: "Dapur Bu Sri" }, v);
        for (const teks of Object.values(r)) {
          expect(teks.length).toBeGreaterThan(0);
          expect(teks).not.toMatch(/\{|\}/);
        }
      }
    }
  });
  it("memakai keterangan waktu bila diisi", () => {
    const semua = [0, 1, 2, 3].map((v) => tulisOtomatis("po", { menu: "Brownies", usaha: "", waktu: "Jumat" }, v).subjudul);
    expect(semua.some((s) => s.includes("Jumat"))).toBe(true);
  });
  it("varian berbeda memberi kalimat berbeda", () => {
    const a = tulisOtomatis("andalan", { menu: "Cilok", usaha: "" }, 0);
    const b = tulisOtomatis("andalan", { menu: "Cilok", usaha: "" }, 1);
    expect(a.subjudul).not.toBe(b.subjudul);
  });
});

describe("buatCaption", () => {
  it("memuat harga, WA, dan hashtag", () => {
    const c = buatCaption({ tujuan: "promo", usaha: "Dapur Bu Sri", menu: "Risol Mayo", harga: "15000", hargaCoret: "20000", waktu: "Minggu", subjudul: "Stok terbatas", ajakan: "Amankan sekarang", wa: "0812" });
    expect(c).toContain("Rp15.000");
    expect(c).toContain("Rp20.000");
    expect(c).toContain("0812");
    expect(c).toContain("#risolmayo");
    expect(c).toContain("#dapurbusri");
  });
});

describe("FORMAT", () => {
  it("ukuran utama sesuai standar platform", () => {
    const f = Object.fromEntries(FORMAT.map((x) => [x.k, [x.w, x.h]]));
    expect(f.feed).toEqual([1080, 1350]);
    expect(f.story).toEqual([1080, 1920]);
    expect(f.kotak).toEqual([1080, 1080]);
  });
});
