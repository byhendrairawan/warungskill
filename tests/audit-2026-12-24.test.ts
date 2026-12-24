import { describe, expect, it, vi } from "vitest";
import { KELOMPOK_ALAT, SEMUA_ALAT, ALAT_JUALAN } from "@/data/alat";
import { existsSync } from "node:fs";
import { cariDi, skorCari } from "@/lib/cari";
import { selCsv } from "@/lib/csv";
import { bagiBayar, barisKasbon, catatKasbon, kelompokKasbon, teksTagihKasbon, teksUmur, umurHari } from "@/lib/kasbon";
import { berlakuSampai, nomorNota, statusNota } from "@/lib/nota";
import { dpSetengah, masihDiurus, statusBayar, type Pesanan } from "@/lib/pesanan";

vi.mock("@/lib/antrean", () => ({ kirimAtauAntre: vi.fn() }));
import { kirimAtauAntre } from "@/lib/antrean";

const pesanan = (x: Partial<Pesanan>): Pesanan => ({ id: "a", pelanggan_id: null, nama: "Bu Rina", wa: null, ambil_tgl: "2026-12-01", ambil_jam: null, items: [], total: 10000, dibayar: 0, status: "selesai", catatan: null, ...x }) as Pesanan;

describe("pesanan", () => {
  it("DP 50% dan sisa tetap berjumlah total untuk angka ganjil", () => {
    for (const t of [15001, 25000, 99999]) expect(dpSetengah(t)).toBeLessThanOrEqual(t);
    expect(dpSetengah(20000)).toBe(10000);
  });
  it("pesanan gratis dianggap lunas", () => expect(statusBayar(pesanan({ total: 0 }))).toBe("lunas"));
  it("pesanan lama yang belum lunas masih diurus, yang lunas tidak", () => {
    expect(masihDiurus(pesanan({}))).toBe(true);
    expect(masihDiurus(pesanan({ status: "baru", dibayar: 10000 }))).toBe(true);
    expect(masihDiurus(pesanan({ dibayar: 10000 }))).toBe(false);
    expect(masihDiurus(pesanan({ status: "batal" }))).toBe(false);
  });
});

describe("CSV", () => {
  it("menetralkan sel yang bisa dibaca Excel sebagai rumus", () => {
    for (const s of ["=1+1", "+62", "-cmd", "@SUM(A1)"]) expect(selCsv(s).replace(/^"/, "")).not.toMatch(/^[=+\-@]/);
    expect(selCsv("Bakso")).toContain("Bakso");
  });
});

describe("kasbon", () => {
  const d = [
    pesanan({ id: "2", pelanggan_id: "p", ambil_tgl: "2026-12-10", total: 30000 }),
    pesanan({ id: "1", pelanggan_id: "p", ambil_tgl: "2026-12-01", total: 20000, dibayar: 5000, wa: "0812" }),
    pesanan({ id: "3", nama: "Pak Budi", total: 5000 }),
    pesanan({ id: "4", nama: " pak budi ", total: 1000 }),
    pesanan({ id: "5", nama: "Lunas", dibayar: 10000 }),
    pesanan({ id: "6", nama: "Belum diambil", status: "baru" }),
  ];
  it("menggabungkan utang per orang, terbesar dulu", () => {
    const o = kelompokKasbon(d);
    expect(o.map((x) => [x.nama, x.sisa, x.catatan.length])).toEqual([["Bu Rina", 45000, 2], ["Pak Budi", 6000, 2]]);
    expect(o[0]).toMatchObject({ tertua: "2026-12-01", wa: "0812" });
    expect(teksTagihKasbon(o[0], "Dapur Sri")).toContain("45.000");
  });
  it("membagi pembayaran ke catatan terlama dulu", () => {
    const c = kelompokKasbon(d)[0].catatan;
    expect(bagiBayar(c, 20000)).toEqual({ ubah: [{ id: "1", dari: 5000, jadi: 20000 }, { id: "2", dari: 0, jadi: 5000 }], lebih: 0 });
    expect(bagiBayar(c, 50000).lebih).toBe(5000);
    expect(bagiBayar(c, 0).ubah).toEqual([]);
  });
  it("umur dihitung dari tanggal", () => {
    expect(umurHari("2026-12-01", "2026-12-24")).toBe(23);
    expect([teksUmur(0), teksUmur(1), teksUmur(23)]).toEqual(["hari ini", "kemarin", "23 hari lalu"]);
  });

  const items = [{ menu_id: "m", nama: "Bakso", jumlah: 2, harga: 10000, modal: 6000 }];
  const x = { id: "k1", tanggal: "2026-12-24", waktu: "2026-12-24T03:00:00Z", items };
  const orang = { nama: "Bu Rina", wa: null, pelanggan_id: null };
  const sbTiruan = (error: { code: string } | null = null) => {
    const jejak: string[] = [];
    return { jejak, sb: { from: () => ({ upsert: async () => (jejak.push("upsert"), { error }), delete: () => ({ eq: async () => (jejak.push("delete"), {}) }) }) } as never };
  };
  it("barisnya langsung selesai dan sudah tercatat, bayar tidak melebihi total", () => {
    expect(barisKasbon(x, orang, 99999)).toMatchObject({ total: 20000, dibayar: 20000, status: "selesai", dicatat: true });
  });
  it("jualan gagal: utangnya dibatalkan lagi", async () => {
    vi.mocked(kirimAtauAntre).mockRejectedValueOnce(new Error("putus"));
    const { sb, jejak } = sbTiruan();
    await expect(catatKasbon(sb, x, orang, 0)).rejects.toThrow("putus");
    expect(jejak).toEqual(["upsert", "delete"]);
  });
  it("aman diulang dengan id yang sama", async () => {
    vi.mocked(kirimAtauAntre).mockResolvedValue("terkirim");
    const { sb, jejak } = sbTiruan();
    await catatKasbon(sb, x, orang, 0);
    await catatKasbon(sb, x, orang, 0);
    expect(jejak).toEqual(["upsert", "upsert"]);
  });
});

describe("nota", () => {
  it("nomor tetap, masa berlaku tidak melewati tanggal ambil", () => {
    const p = pesanan({ id: "ab12-cd", ambil_tgl: "2026-12-26" });
    expect(nomorNota(p, "nota")).toBe("NOTA/20261226/AB12");
    expect(nomorNota(p, "penawaran")).toBe("PH/20261226/AB12");
    expect(berlakuSampai("2026-12-24", 7, "2026-12-26")).toBe("2026-12-26");
    expect(berlakuSampai("2026-12-24", 7, "2027-02-01")).toBe("2026-12-31");
    expect([statusNota(p), statusNota({ total: 10, dibayar: 5 }), statusNota({ total: 10, dibayar: 10 })]).toEqual(["BELUM DIBAYAR", "BELUM LUNAS (DP)", "LUNAS"]);
  });
});

describe("cari", () => {
  it("semua kata harus ada, nama yang persis di atas", () => {
    expect(skorCari("bakso kuah", "Kuah Bakso")).not.toBeNull();
    expect(skorCari("bakso ayam", "Kuah Bakso")).toBeNull();
    expect(skorCari("  ", "apa saja")).toBeNull();
    expect(cariDi("stok", SEMUA_ALAT, (a) => [a.t, a.kata]).isi[0].href).toBe("/jualan/stok");
  });
  it.each([["utang", "/jualan/kasbon"], ["invoice", "/jualan/pesanan"], ["gofood", "/alat/harga-jual"], ["pinjaman", "/jualan/laporan/kur"]])("kata sehari-hari %s menemukan %s", (q, href) => {
    expect(cariDi(q, SEMUA_ALAT, (a) => [a.t, `${a.d} ${a.kata ?? ""}`]).isi.map((a) => a.href)).toContain(href);
  });
  it("semua alat punya halaman dan alamatnya tidak kembar", () => {
    for (const a of [...SEMUA_ALAT, ...ALAT_JUALAN, ...KELOMPOK_ALAT.flatMap((k) => k.isi)]) expect(existsSync(`src/app/(app)${a.href}/page.tsx`), a.href).toBe(true);
    expect(new Set(SEMUA_ALAT.map((a) => a.href)).size).toBe(SEMUA_ALAT.length);
  });
});
