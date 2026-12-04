import { describe, expect, it } from "vitest";
import { RESEP } from "@/data/resep";
import { bahanDenganHarga } from "@/lib/hitung";
import { alergen, kodeProduksi, komposisi, muatA4, namaLabel, pirtValid, tambahHari, tanggalLabel, UMUR_SIMPAN, SIMPAN_AWAL } from "@/lib/label";

describe("komposisi", () => {
  it("menyingkat nama bahan katalog", () => {
    expect(namaLabel("Tepung terigu serbaguna")).toBe("Tepung terigu");
    expect(namaLabel("Gula merah / gula jawa")).toBe("Gula merah");
    expect(namaLabel("Tepung tapioka (aci)")).toBe("Tepung tapioka");
    expect(namaLabel("Kacang tanah kupas")).toBe("Kacang tanah");
  });
  it("urut dari terbanyak, butir dihitung kira-kira beratnya, gas dibuang", () => {
    const k = komposisi([
      { nama: "Gula pasir", jumlah: 100, satuan: "gram" },
      { nama: "Telur ayam", jumlah: 4, satuan: "butir" }, // ±220 g
      { nama: "Tepung terigu serbaguna", jumlah: 250, satuan: "gram" },
      { nama: "Gas", jumlah: 1, satuan: "" },
      { nama: "Gula pasir", jumlah: 50, satuan: "gram" },
    ]);
    expect(k).toEqual(["Tepung terigu", "Telur ayam", "Gula pasir"]);
  });
  it("semua resep menghasilkan komposisi", () => {
    for (const r of RESEP) {
      const k = komposisi(r.bahan.map(([key, q]) => { const b = bahanDenganHarga(key)!; return { nama: b.nama, jumlah: q, satuan: b.satuan }; }));
      expect(k.length, r.slug).toBeGreaterThan(0);
      expect(k.every((n) => n.length > 1), r.slug).toBe(true);
    }
  });
});

describe("alergen", () => {
  it("mendeteksi alergen umum", () => {
    expect(alergen(["Tepung terigu", "Telur ayam", "Susu cair UHT", "Kecap manis"])).toEqual(["gluten (gandum)", "telur", "susu", "kedelai"]);
    expect(alergen(["Gula pasir", "Air"])).toEqual([]);
    expect(alergen(["Ebi"])).toEqual(["udang/krustasea"]);
  });
});

describe("tanggal & kode", () => {
  it("menambah hari melewati akhir bulan/tahun", () => {
    expect(tambahHari("2026-12-30", 3)).toBe("2027-01-02");
    expect(tambahHari("2026-02-27", 2)).toBe("2026-03-01");
  });
  it("format tanggal & kode produksi", () => {
    expect(tanggalLabel("2026-12-04")).toBe("04 Des 2026");
    expect(kodeProduksi("2026-12-04", "b")).toBe("041226-B");
    expect(tanggalLabel("")).toBe("");
  });
  it("nomor P-IRT 15 digit", () => {
    expect(pirtValid("2063374010123-27")).toBe(true);
    expect(pirtValid("123")).toBe(false);
  });
  it("cara simpan awal tiap kategori selalu punya umur simpan", () => {
    for (const [k, s] of Object.entries(SIMPAN_AWAL)) expect(UMUR_SIMPAN[k as keyof typeof UMUR_SIMPAN][s], k).toBeGreaterThan(0);
  });
});

describe("lembar A4", () => {
  it("menghitung label yang muat", () => {
    expect(muatA4(50, 50)).toEqual({ kol: 3, bar: 5, total: 15 });
    expect(muatA4(100, 60)).toEqual({ kol: 1, bar: 4, total: 4 });
    expect(muatA4(60, 90)).toEqual({ kol: 3, bar: 3, total: 9 });
  });
});
