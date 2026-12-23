import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SEMUA_SLUG, cariResep } from "@/data/katalog";
import { ALAS, ilustrasiResep } from "@/lib/ilustrasi";

const g = (nama: string, kategori: Parameters<typeof ilustrasiResep>[0]["kategori"]) => ilustrasiResep({ nama, kategori });

describe("ilustrasi resep tanpa foto", () => {
  it("setiap resep mendapat gambar yang berkasnya ada", () => {
    const hitung: Record<string, number> = {};
    for (const s of SEMUA_SLUG) {
      const r = cariResep(s)!;
      const k = ilustrasiResep(r);
      hitung[k] = (hitung[k] ?? 0) + 1;
      expect(existsSync(`public/ilustrasi/${k}.svg`), `${r.nama} -> ${k}`).toBe(true);
      expect(ALAS[k], k).toBeTruthy();
    }
    if (process.env.LIHAT) {
      console.log(hitung);
      for (const k of ["tumis", "gorengan", "tradisional", "jus", "puding", "roti"]) console.log(k, SEMUA_SLUG.map((s) => cariResep(s)!).filter((r) => ilustrasiResep(r) === k).slice(0, 60).map((r) => r.nama).join(" | "));
    }
  });
  it("mengikuti jenis masakannya, bukan sekadar kata di namanya", () => {
    expect(g("Nasi Goreng Kampung", "makanan-berat")).toBe("nasi");
    expect(g("Sambal Teri Medan", "jajanan-gurih")).toBe("sambal");
    expect(g("Roti Ayam Bumbu", "roti")).toBe("roti");
    expect(g("Es Kopi Susu Aren", "minuman")).toBe("kopi");
    expect(g("Es Krim Kopi", "dessert")).toBe("eskrim");
    expect(g("Ayam Saus Lemon", "makanan-berat")).toBe("ayam");
    expect(g("Nasi Ayam Geprek Sambal Bawang", "makanan-berat")).toBe("nasi");
    expect(g("Pisang Goreng Kopong", "kue-manis")).toBe("gorengan");
    expect(g("Pisang Cokelat Lumer", "jajanan-gurih")).toBe("gorengan");
  });
});
