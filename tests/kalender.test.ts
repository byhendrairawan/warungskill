import { describe, expect, it } from "vitest";
import { buatKalender, csvKalender, hitungPaket, momenDalam, MOMEN } from "@/lib/kalender";

describe("kalender konten", () => {
  const k = buatKalender({ awal: "2026-12-04", menu: ["Risol Mayo", "Cireng"], usaha: "Dapur Bu Sri" });
  it("membuat 30 hari berurutan dengan hari yang benar", () => {
    expect(k).toHaveLength(30);
    expect(k[0]).toMatchObject({ tanggal: "2026-12-04", hari: "Jumat" });
    expect(k[29].tanggal).toBe("2027-01-02");
  });
  it("menyisipkan momen musiman dengan hitung mundur", () => {
    const natal = k.filter((x) => x.momen === "Natal").map((x) => x.judul);
    expect(natal).toContain("Natal H-7");
    expect(natal).toContain("Besok Natal");
    expect(natal).toContain("Hari Natal");
    expect(k.find((x) => x.tanggal === "2027-01-01")!.judul).toBe("Hari Tahun Baru 2027");
  });
  it("mengisi nama menu & usaha, tanpa sisa placeholder", () => {
    expect(k.every((x) => !x.caption.includes("{") && !x.ide.includes("{"))).toBe(true);
    expect(k.some((x) => x.caption.includes("Risol Mayo"))).toBe(true);
    expect(k.some((x) => x.caption.includes("Dapur Bu Sri"))).toBe(true);
  });
  it("tidak terus-terusan jualan: promo paling banyak separuh", () => {
    expect(k.filter((x) => x.pilar === "promo").length).toBeLessThanOrEqual(15);
    expect(new Set(k.map((x) => x.pilar)).size).toBeGreaterThanOrEqual(6);
  });
  it("tetap jalan tanpa menu", () => {
    const t = buatKalender({ awal: "2027-04-01", menu: [], usaha: "" });
    expect(t).toHaveLength(30);
    expect(t.every((x) => x.caption.length > 10)).toBe(true);
  });
  it("momen Lebaran dipromosikan sebulan sebelumnya", () => {
    expect(momenDalam("2027-02-08", 30).map((m) => m.k)).toEqual(expect.arrayContaining(["lebaran-2027", "ramadan-2027", "valentine-2027"]));
    expect(MOMEN.every((m) => /^\d{4}-\d{2}-\d{2}$/.test(m.tanggal))).toBe(true);
  });
  it("CSV punya kepala kolom & 30 baris", () => {
    expect(csvKalender(k).split("\n")).toHaveLength(31);
  });
});

describe("paket musiman", () => {
  const menu = [{ nama: "Risol Mayo", harga: 5000, modal: 2200 }, { nama: "Kue Nastar", harga: 60000, modal: 32000 }];
  it("menghitung hemat & untung, abaikan menu tak dikenal", () => {
    const p = hitungPaket([{ menu: "risol mayo", jumlah: 10 }, { menu: "Kue Nastar", jumlah: 1 }, { menu: "Menu Hantu", jumlah: 3 }], menu, 100000, 5000);
    expect(p.normal).toBe(110000);
    expect(p.modal).toBe(22000 + 32000 + 5000);
    expect(p.untung).toBe(41000);
    expect(p.hemat).toBe(10000);
    expect(p.isi.map((i) => i.menu)).toEqual(["Risol Mayo", "Kue Nastar"]);
  });
});
