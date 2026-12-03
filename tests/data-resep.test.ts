// Menjaga data resep tetap konsisten setiap kali resep baru ditambahkan.
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import path from "node:path";
import { RESEP } from "@/data/resep";
import { KATEGORI, KATEGORI_LAMA } from "@/data/kategori";
import { BAHAN_MAP, ALAT_MAP } from "@/data/bahan";
import { FOTO_RESEP } from "@/data/foto-resep";
import { hitungResep } from "@/lib/hitung";

describe("data resep", () => {
  it("slug unik dan aman untuk URL", () => {
    const slugs = RESEP.map((r) => r.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("kategori menurut jenis: tiap kelompok berisi, tautan lama tetap sah", () => {
    for (const k of Object.keys(KATEGORI)) expect(RESEP.some((r) => r.kategori === k), k).toBe(true);
    for (const k of Object.values(KATEGORI_LAMA)) expect(KATEGORI[k]).toBeDefined();
    // Minuman tidak boleh tercecer di kelompok lain
    for (const r of RESEP) if (/^(es (teh|kopi|cokelat|susu|jeruk|cincau|boba)|kopi|susu|thai tea)/i.test(r.nama)) expect(r.kategori, r.nama).toBe("minuman");
  });

  it.each(RESEP.map((r) => [r.slug, r] as const))("%s: isi lengkap dan masuk akal", (_s, r) => {
    expect(KATEGORI[r.kategori], "kategori").toBeDefined();
    expect(r.nama.trim()).not.toBe("");
    expect(r.hasil).toBeGreaterThan(0);
    expect(r.hargaJual).toBeGreaterThan(0);
    expect(r.hargaPasar[0]).toBeLessThanOrEqual(r.hargaPasar[1]);
    expect(r.langkah.length).toBeGreaterThan(0);
    for (const [k, q] of [...r.bahan, ...r.kemasan]) {
      expect(BAHAN_MAP[k], `bahan "${k}" tidak ada di daftar bahan`).toBeDefined();
      expect(q).toBeGreaterThan(0);
    }
    for (const a of r.alat) expect(ALAT_MAP[a], `alat "${a}" tidak ada`).toBeDefined();
    const h = hitungResep(r);
    expect(Number.isFinite(h.hppPerPorsi)).toBe(true);
    expect(h.hppPerPorsi).toBeGreaterThan(0);
    expect(h.untungPerPorsi, "harga jual saran harus di atas modal").toBeGreaterThan(0);
  });

  it("setiap foto yang terdaftar benar-benar ada", () => {
    for (const slug of FOTO_RESEP) {
      expect(existsSync(path.join(__dirname, "..", "public", "resep", `${slug}.webp`)), slug).toBe(true);
      expect(RESEP.some((r) => r.slug === slug), `foto untuk resep yang tidak ada: ${slug}`).toBe(true);
    }
  });
});
