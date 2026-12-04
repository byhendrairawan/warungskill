import { describe, expect, it } from "vitest";
import type { ResepKartu } from "@/data/kategori";
import { belanjaGabungan, formatJumlah, teksBelanja } from "@/lib/belanja";

const r = (slug: string, bahan: [string, number][], kemasan: [string, number][] = [], gas = 3000): ResepKartu =>
  ({ slug, nama: slug.toUpperCase(), kategori: "kue-manis", emoji: "🍪", kesulitan: "Mudah", durasiMenit: 30, hasil: 20, satuan: "pcs", hargaJual: 3000, gasPerMasak: gas, bahan, kemasan, alat: [] }) as ResepKartu;

const DAFTAR = [r("a", [["terigu", 600]], [["kemasan-mika", 20]]), r("b", [["terigu", 600], ["tapioka", 100]], [["kemasan-mika", 10]])];

describe("belanjaGabungan", () => {
  it("menjumlahkan bahan yang sama sebelum dibulatkan ke kemasan", () => {
    const h = belanjaGabungan(DAFTAR, [{ slug: "a", batch: 1 }, { slug: "b", batch: 1 }]);
    const terigu = h.baris.find((x) => x.key === "terigu")!;
    expect(terigu.pakai).toBe(1200);
    expect(terigu.beli).toBe(2);
    expect(terigu.sisa).toBe(800);
    expect(terigu.untuk).toEqual(["A", "B"]);
    // per resep: terigu 1+1 kg, mika 1+1 pak, tapioka 1; gabungan: terigu 2, mika 2 (30 pcs), tapioka 1 → sama
    expect(h.total).toBe(2 * 13000 + 2 * 25000 + 8000 + 6000);
  });

  it("menghitung penghematan saat sisa kemasan terpakai resep lain", () => {
    const d = [r("x", [["terigu", 400]]), r("y", [["terigu", 400]])];
    const h = belanjaGabungan(d, [{ slug: "x", batch: 1 }, { slug: "y", batch: 1 }]);
    expect(h.terpisah - h.gas).toBe(26000);
    expect(h.total - h.gas).toBe(13000);
    expect(h.hemat).toBe(13000);
  });

  it("mengalikan dengan jumlah masak dan mengabaikan batch 0 / slug asing", () => {
    const h = belanjaGabungan(DAFTAR, [{ slug: "a", batch: 3 }, { slug: "b", batch: 0 }, { slug: "zzz", batch: 2 }]);
    expect(h.resep).toHaveLength(1);
    expect(h.resep[0].porsi).toBe(60);
    expect(h.baris.find((x) => x.key === "terigu")!.pakai).toBe(1800);
    expect(h.gas).toBe(9000);
  });

  it("memakai harga override pengguna", () => {
    const h = belanjaGabungan(DAFTAR, [{ slug: "a", batch: 1 }], { terigu: { isiBeli: 1000, hargaBeli: 20000 } });
    expect(h.baris.find((x) => x.key === "terigu")!.harga).toBe(20000);
  });

  it("mengurutkan bahan dulu baru kemasan", () => {
    const h = belanjaGabungan(DAFTAR, [{ slug: "b", batch: 1 }]);
    expect(h.baris.at(-1)!.jenis).toBe("kemasan");
  });

  it("format jumlah dan teks WA", () => {
    expect(formatJumlah(1500, "gram")).toBe("1,5 kg");
    expect(formatJumlah(250, "ml")).toBe("250 ml");
    expect(formatJumlah(2000, "ml")).toBe("2 liter");
    const t = teksBelanja(belanjaGabungan(DAFTAR, [{ slug: "a", batch: 1 }, { slug: "b", batch: 1 }]));
    expect(t).toContain("*Kemasan:*");
    expect(t).toContain("Tepung terigu serbaguna: 2 x 1 kg");
  });
});
