import { describe, expect, it } from "vitest";
import { KELAS } from "@/data/materi";
import { KELAS_GEPREK, VIDEO_GEPREK } from "@/data/materi-geprek";
import { dariYoutube, urlBuka, urlGambar, urlPratinjau } from "@/data/materi-tipe";
import { PANDUAN, panduanUntukVideo } from "@/data/panduan-geprek";
import { existsSync } from "node:fs";
import { FOTO_KHUSUS } from "@/data/foto-khusus";
import { fotoResep } from "@/data/foto-resep";
import { SEMUA_SLUG } from "@/data/katalog";
import { videoUntukResep } from "@/data/video-singkat";

const isi = KELAS_GEPREK.bagian.flatMap((b) => b.isi);

describe("kelas training ayam geprek", () => {
  it("16 part urut, 8 video bonus, dan semua id unik", () => {
    expect(VIDEO_GEPREK.map((m) => Number(m.judul.match(/^Part (\d+):/)?.[1]))).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
    expect(isi.filter((m) => m.jenis === "video")).toHaveLength(24);
    const semua = KELAS.flatMap((k) => k.bagian.flatMap((b) => b.isi));
    expect(new Set(isi.map((m) => m.id)).size).toBe(isi.length);
    // Hanya video kelas ini yang dikenali sebagai YouTube
    expect(semua.filter((m) => dariYoutube(m.id)).map((m) => m.id).sort()).toEqual(isi.filter((m) => m.jenis === "video").map((m) => m.id).sort());
  });
  it("alamat YouTube dan Drive tidak tertukar", () => {
    expect(urlPratinjau("CMw5MI_f8-4")).toContain("youtube-nocookie.com/embed/CMw5MI_f8-4");
    expect(urlBuka("CMw5MI_f8-4")).toContain("watch?v=CMw5MI_f8-4");
    expect(urlGambar("CMw5MI_f8-4", 240)).toContain("i.ytimg.com/vi/CMw5MI_f8-4/mqdefault");
    expect(urlGambar("1oxWpTktkEiO8XpeMK4j5r5SSzHNWLqId", 240)).toContain("drive.google.com");
  });
  it("tiap panduan punya isi, dan tautan video serta resepnya ada", () => {
    expect(Object.keys(PANDUAN).sort()).toEqual(isi.filter((m) => m.jenis === "panduan").map((m) => m.id).sort());
    for (const p of Object.values(PANDUAN)) {
      for (const v of p.video) expect(isi.some((m) => m.id === v)).toBe(true);
      for (const r of p.resep) expect(SEMUA_SLUG).toContain(r.href.replace("/resep/", ""));
    }
    expect(panduanUntukVideo("CMw5MI_f8-4")).toBe("panduan-bumbu-dan-tepung");
  });
  it("tidak memuat nomor telepon dan dokumen lama yang memuatnya sudah dilepas", () => {
    expect(JSON.stringify([KELAS_GEPREK, PANDUAN])).not.toMatch(/08\d{2}|62 ?8\d{2}|Ranto|Rizky/);
    expect(JSON.stringify(KELAS)).not.toContain("1I5sJKQInaWsfRLT5Le9vOxKWZwhNI_3P");
  });
  it("foto materi ada berkasnya dan dipakai resep yang ada", () => {
    for (const [slug, foto] of Object.entries(FOTO_KHUSUS)) {
      expect(SEMUA_SLUG).toContain(slug);
      expect(fotoResep(slug)).toBe(`/resep/${foto}.webp`);
    }
    const dipakai = [...Object.values(FOTO_KHUSUS), ...Object.values(PANDUAN).flatMap((p) => p.bagian.flatMap((b) => b.foto ?? []))];
    expect(new Set(dipakai).size).toBe(12);
    for (const f of dipakai) expect(existsSync(`public/resep/${f}.webp`), f).toBe(true);
  });
  it("resep geprek menawarkan video geprek yang sesuai lebih dulu", () => {
    expect(videoUntukResep("Ayam Geprek Sambal D: Ijo")?.video[0].judul).toContain("ijo");
    expect(videoUntukResep("Ayam Geprek Sambal E: Keju Mozzarella")?.video.map((v) => v.judul).join()).toContain("mozzarella");
  });
});
