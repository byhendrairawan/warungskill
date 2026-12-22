import { describe, expect, it } from "vitest";
import { balikModal, hargaSaran, hitungResep, rupiah, untungAtauRugi, biayaPakai } from "@/lib/hitung";
import { dariResep, hitungHpp, HPP_KOSONG } from "@/lib/hpp";
import { tujuanAman } from "@/lib/aman";
import { RESEP_MAP } from "@/data/resep";
import { BAHAN_MAP } from "@/data/bahan";

describe("hitung modal", () => {
  const r = RESEP_MAP["risol-mayo-sosis"];

  it("HPP per porsi = total modal sekali masak / jumlah hasil", () => {
    const h = hitungResep(r);
    expect(h.hppPerPorsi).toBeCloseTo(h.totalBatch / r.hasil);
    expect(h.untungPerPorsi).toBeCloseTo(r.hargaJual - h.hppPerPorsi);
  });

  it("harga bahan dari pengguna ikut dihitung", () => {
    const [kunci] = r.bahan[0];
    const b = BAHAN_MAP[kunci];
    const normal = hitungResep(r).totalBatch;
    const mahal = hitungResep(r, { [kunci]: { isiBeli: b.isiBeli, hargaBeli: b.hargaBeli * 2 } }).totalBatch;
    expect(mahal).toBeGreaterThan(normal);
  });

  it("bahan tak dikenal tidak membuat error", () => {
    expect(biayaPakai("tidak-ada", 100)).toBe(0);
  });

  it("balik modal", () => {
    expect(balikModal(100000, 2000)).toBe(50);
    expect(balikModal(100001, 2000)).toBe(51);
    expect(balikModal(100000, 0)).toBe(Infinity);
  });

  it("harga saran dibulatkan ke Rp500 dan margin dibatasi", () => {
    expect(hargaSaran(3000, 40)).toBe(5000);
    expect(hargaSaran(3000, 0)).toBe(3000);
    expect(Number.isFinite(hargaSaran(3000, 150))).toBe(true);
  });

  it("format rupiah", () => {
    expect(rupiah(1758.4)).toBe("Rp1.758");
    expect(rupiah(0)).toBe("Rp0");
    expect(rupiah(-0.3)).toBe("Rp0");
    expect(rupiah(-5310000)).toBe("−Rp5.310.000");
    expect(untungAtauRugi(-200)).toBe("rugi ±Rp200");
    expect(untungAtauRugi(200)).toBe("untung ±Rp200");
  });
});

describe("kalkulator HPP", () => {
  it("templat dari resep bawaan sama dengan hitungan resep", () => {
    const r = RESEP_MAP["risol-mayo-sosis"];
    const d = dariResep(r, {})!;
    expect(hitungHpp(d).total).toBeCloseTo(hitungResep(r).totalBatch);
    expect(dariResep(null, {})).toBeNull();
  });

  it("porsi 0 tidak menghasilkan angka tak hingga", () => {
    expect(hitungHpp({ ...HPP_KOSONG, porsi: 0 }).hpp).toBe(0);
  });
});

describe("tujuan setelah masuk", () => {
  it.each([
    ["/resep", "/resep"],
    ["/toko-saya?x=1", "/toko-saya?x=1"],
    ["//evil.com", "/"],
    ["/\\evil.com", "/"],
    ["https://evil.com", "/"],
    ["/masuk", "/"],
    [null, "/"],
  ])("%s → %s", (masuk, hasil) => expect(tujuanAman(masuk)).toBe(hasil));
});

import { pesanGalat } from "@/lib/galat";
describe("pesan galat", () => {
  it("tidak menampilkan pesan teknis ke pengguna", () => {
    expect(pesanGalat({ message: "TypeError: Failed to fetch" })).toMatch(/koneksi internet/);
    expect(pesanGalat({ code: "23505", message: "duplicate key value" })).toMatch(/sudah ada/);
    expect(pesanGalat({ message: "JWT expired" })).toMatch(/masuk lagi/);
    expect(pesanGalat({ message: "relation xyz does not exist" }, "Gagal menghapus")).toBe("Gagal menghapus. Coba lagi sebentar lagi.");
  });
});
