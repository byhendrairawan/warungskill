import { describe, expect, it } from "vitest";
import { RESEP } from "@/data/resep";
import { RESEP_GEPREK } from "@/data/resep-geprek";
import { BAHAN_MAP } from "@/data/bahan";
import { jamTunggu, judulBagian, skalaTakaran } from "@/lib/takaran";

const teks = (r: (typeof RESEP)[number]) => r.langkah.map((l) => l.t).join(" ").toLowerCase();
const slug = (syarat: (r: (typeof RESEP)[number]) => boolean) => RESEP.filter(syarat).map((r) => r.slug);

describe("akurasi semua resep", () => {
  it("durasi tidak lebih pendek dari jumlah waktu langkahnya", () => {
    expect(slug((r) => r.langkah.reduce((a, l) => a + (l.menit ?? 0), 0) > r.durasiMenit)).toEqual([]);
  });

  it("langkah yang memakai oven menyebut suhunya", () => {
    expect(slug((r) => /\boven\b/.test(teks(r)) && !/\d+\s?°/.test(teks(r)))).toEqual([]);
  });

  it("setiap resep punya minimal tiga langkah", () => {
    expect(slug((r) => r.langkah.length < 3)).toEqual([]);
  });

  it("alat utama yang disebut di langkah ada di daftar alat", () => {
    const wajib: [string, RegExp][] = [["oven", /\bdi oven\b/], ["blender", /(^|\. )blender /], ["kukusan", /(^|\. )kukus /], ["mixer", /\bmixer\b/], ["teflon", /\bteflon\b/]];
    const kurang = RESEP.flatMap((r) => wajib.filter(([k, p]) => p.test(teks(r)) && !r.alat.includes(k)).map(([k]) => `${r.slug}: ${k}`));
    expect(kurang).toEqual([]);
  });

  it("tidak ada sisa salah baca seperti ml telur atau aires", () => {
    const rusak = /\bml telur\b|\baires\b|\( \+$|monin|gram-/i;
    expect(slug((r) => rusak.test([...(r.bahanAsli ?? []), teks(r)].join("\n")))).toEqual([]);
  });
});

describe("varian ayam geprek", () => {
  const hpp = (r: (typeof RESEP)[number]) => {
    const jumlah = (d: [string, number][]) => d.reduce((a, [k, q]) => a + (BAHAN_MAP[k].hargaBeli / BAHAN_MAP[k].isiBeli) * q, 0);
    return (jumlah(r.bahan as [string, number][]) + jumlah(r.kemasan as [string, number][]) + r.gasPerMasak) / r.hasil;
  };

  it("ada original dan sambal A sampai J, semuanya masuk katalog", () => {
    expect(RESEP_GEPREK).toHaveLength(11);
    expect(RESEP_GEPREK[0].slug).toBe("ayam-geprek-original");
    "abcdefghij".split("").forEach((h, i) => expect(RESEP_GEPREK[i + 1].slug).toMatch(new RegExp(`^ayam-geprek-sambal-${h}-`)));
    const semua = new Set(RESEP.map((r) => r.slug));
    expect(RESEP_GEPREK.every((r) => semua.has(r.slug))).toBe(true);
  });

  it.each(RESEP_GEPREK.map((r) => [r.slug, r] as const))("%s: modal wajar, ayam matang aman, sambal terpisah", (_s, r) => {
    const modal = hpp(r);
    expect(modal).toBeGreaterThan(7000);
    expect(modal / r.hargaJual).toBeLessThanOrEqual(0.5);
    expect(teks(r)).toMatch(/170\s?°/);
    expect(r.bahanAsli?.filter(judulBagian).some((b) => /sambal/i.test(b))).toBe(true);
  });
});

describe("takaran untuk memasak", () => {
  it("menyesuaikan angka di awal baris", () => {
    expect(skalaTakaran("250 gram terigu", 2)).toBe("500 gram terigu");
    expect(skalaTakaran("1/2 sdt garam", 3)).toBe("1 1/2 sdt garam");
    expect(skalaTakaran("1 1/2 sdm gula", 2)).toBe("3 sdm gula");
    expect(skalaTakaran("5-6 lembar daun jeruk", 2)).toBe("10-12 lembar daun jeruk");
    expect(skalaTakaran("8 gram garam (±1 1/2 sdt)", 2)).toBe("16 gram garam (±3 sdt)");
    expect(skalaTakaran("Garam secukupnya", 2)).toBe("Garam secukupnya");
  });

  it("mengenali judul bagian", () => {
    expect(judulBagian("Sambal:")).toBe(true);
    expect(judulBagian("100 gram cabai")).toBe(false);
  });

  it("menghitung jam menunggu yang belum masuk durasi", () => {
    expect(jamTunggu([{ t: "Simpan di kulkas 2 jam." }, { t: "Goreng.", menit: 10 }], 30)).toBe(2);
    expect(jamTunggu([{ t: "Simpan di kulkas 2 jam." }], 180)).toBe(0);
    expect(jamTunggu([{ t: "Rebus sampai empuk.", menit: 60 }], 60)).toBe(0);
  });
});
