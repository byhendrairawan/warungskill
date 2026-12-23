import { beforeEach, describe, expect, it, vi } from "vitest";
import { bacaDraf, drafBaru, hapusDraf, kunciDraf, simpanDraf } from "@/lib/draf-hpp";
import { HPP_KOSONG } from "@/lib/hpp";
import { catatanResep, catatDilihat, resepDilihat, simpanCatatanResep } from "@/lib/jejak-resep";
import { lamaTidakPesan, menuKesukaan, ringkasBelanja } from "@/lib/pelanggan";
import { cocokCari, salinPesanan, teksNota, type Pesanan } from "@/lib/pesanan";
import { cariResep, SEMUA_SLUG } from "@/data/katalog";
import { resepMirip } from "@/data/mirip";

beforeEach(() => {
  const isi = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => isi.get(k) ?? null, setItem: (k: string, v: string) => void isi.set(k, v), removeItem: (k: string) => void isi.delete(k) });
});

const p: Pesanan = { id: "p1", pelanggan_id: "c1", nama: "Bu Rina", wa: "0811", ambil_tgl: "2026-12-01", ambil_jam: "10:00", total: 105000, dibayar: 105000, status: "selesai", catatan: "tidak pedas", dicatat: true, items: [{ menu_id: "m1", nama: "Risol", jumlah: 20, harga: 5000, modal: 2000 }, { menu_id: "lama", nama: "Pastel", jumlah: 1, harga: 5000, modal: 1000 }] };

describe("pesanan", () => {
  it("pesan lagi memakai harga menu terbaru dan mulai dari belum dibayar", () => {
    const s = salinPesanan(p, [{ id: "m1", nama: "Risol Mayo", harga: 6000, modal: 2500 }], "2026-12-24");
    expect(s).toMatchObject({ pelanggan_id: "c1", ambil_tgl: "2026-12-24", total: 125000, dibayar: 0, status: "baru", dicatat: false });
    expect(s.items[0]).toMatchObject({ nama: "Risol Mayo", harga: 6000, modal: 2500, jumlah: 20 });
    expect(s.items[1].menu_id).toBeNull(); // menunya sudah dihapus: jangan menunjuk id yang tidak ada
    expect(s).not.toHaveProperty("id");
  });
  it("cari cocok di nama, isi, dan catatan", () => {
    expect(cocokCari(p, "rina RISOL")).toBe(true);
    expect(cocokCari(p, "tidak pedas")).toBe(true);
    expect(cocokCari(p, "rina bakso")).toBe(false);
  });
  it("nota menyebut lunas atau sisa", () => {
    expect(teksNota(p)).toContain("Lunas");
    expect(teksNota({ ...p, dibayar: 5000 })).toContain("sisa Rp100.000");
  });
});

describe("pelanggan", () => {
  it("ringkasan, lama tidak pesan, menu kesukaan", () => {
    const s = ringkasBelanja([{ pelanggan_id: "a", total: 10, ambil_tgl: "2026-11-01" }, { pelanggan_id: "a", total: 20, ambil_tgl: "2026-11-23" }, { pelanggan_id: null, total: 5, ambil_tgl: "2026-12-01" }]);
    expect(s).toEqual({ a: { n: 2, total: 30, terakhir: "2026-11-23" } });
    expect(lamaTidakPesan(s.a, "2026-12-23")).toBe(true);
    expect(lamaTidakPesan(s.a, "2026-12-22")).toBe(false);
    expect(lamaTidakPesan(undefined, "2026-12-23")).toBe(false);
    expect(menuKesukaan([p, { ...p, status: "batal" }])).toEqual([{ nama: "Risol", jumlah: 20 }, { nama: "Pastel", jumlah: 1 }]);
  });
});

describe("draf HPP", () => {
  it("per akun, kalah oleh versi server yang lebih baru, bisa dihapus", () => {
    const k = kunciDraf(HPP_KOSONG);
    simpanDraf(k, "u1", { ...HPP_KOSONG, nama: "Risol" });
    expect(bacaDraf(k, "u1")?.d.nama).toBe("Risol");
    expect(bacaDraf(k, "u2")).toBeNull();
    expect(bacaDraf(k, "u1", Date.now() + 1000)).toBeNull();
    expect(drafBaru("u1")).toHaveLength(1);
    hapusDraf(k);
    expect(bacaDraf(k, "u1")).toBeNull();
  });
  it("isi penyimpanan yang rusak tidak membuat galat", () => {
    localStorage.setItem("ws_draf_hpp", "[rusak");
    localStorage.setItem("ws_resep_catatan", "5");
    expect(drafBaru("u1")).toEqual([]);
    expect(catatanResep("x")).toBe("");
  });
});

describe("jejak & resep mirip", () => {
  it("terakhir dibuka: terbaru dulu, tanpa kembar, maksimal 10", () => {
    for (let i = 0; i < 12; i++) catatDilihat(`r${i}`);
    catatDilihat("r5");
    expect(resepDilihat()).toHaveLength(10);
    expect(resepDilihat().slice(0, 2)).toEqual(["r5", "r11"]);
    simpanCatatanResep("r1", "gula 80 g");
    expect(catatanResep("r1")).toBe("gula 80 g");
    simpanCatatanResep("r1", " ");
    expect(catatanResep("r1")).toBe("");
  });
  it("mirip: tidak memuat dirinya, kategori sama, halal tidak tercampur non-halal", () => {
    for (const slug of SEMUA_SLUG.filter((_, i) => i % 40 === 0)) {
      const r = cariResep(slug)!;
      const m = resepMirip(r);
      expect(m.length).toBeLessThanOrEqual(4);
      expect(m.every((x) => x.slug !== slug && x.kategori === r.kategori && !!x.nonHalal === !!r.nonHalal)).toBe(true);
    }
  });
});
