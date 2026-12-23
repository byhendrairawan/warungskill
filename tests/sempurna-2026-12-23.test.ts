// Uji untuk transaksi kasir, antrean offline, laporan, tugas Beranda, dan cadangan data (Des 2026)
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { HARI_KOSONG, barisTransaksi, daftarTertunda, dariCatatanLama, gabungHari, kirimTransaksi, sinkronAntrean, tambahTertunda, tertundaUntuk, bacaMenuCache, simpanMenuCache, type CatatanTertunda } from "@/lib/antrean";
import { hitungLaci, ringkasMetode, teksStruk, totalTransaksi } from "@/lib/transaksi";
import { bandingBulanLalu, perHari } from "@/lib/keuangan";
import { hitungTugas } from "@/lib/tugas";
import { TABEL_CADANGAN, keLembar } from "@/lib/cadangan";
import { buatXlsx } from "@/lib/xlsx";
import { batasSumbu } from "@/components/GrafikHarian";

const item = (menu_id: string | null, jumlah: number, harga = 5000, modal = 2000) => ({ menu_id, nama: `Menu ${menu_id}`, jumlah, harga, modal });
const catatan = (id: string, x: Partial<CatatanTertunda> = {}): CatatanTertunda => ({ id: `${id.padStart(8, "0")}-0000-4000-8000-00000000000a`, tanggal: "2026-12-23", waktu: "2026-12-23T03:00:00.000Z", items: [item("a", 1)], metode: "tunai", diterima: null, uid: "u1", ...x });

function pasangLS(penuh = false) {
  const m = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { if (penuh) throw new Error("QuotaExceeded"); m.set(k, v); }, removeItem: (k: string) => m.delete(k) });
  return m;
}

/** Server palsu yang mengingat id transaksi, seperti fungsi catat_transaksi */
function server(o: { putusSetelahSimpan?: number; saatKirim?: () => void } = {}) {
  const tercatat = new Set<string>();
  let putus = o.putusSetelahSimpan ?? 0;
  const sb = {
    auth: { getSession: async () => ({ data: { session: { user: { id: "u1" } } } }) },
    rpc: async (_: string, p: { p_id: string }) => {
      o.saatKirim?.();
      tercatat.add(p.p_id);
      if (putus-- > 0) return { error: { message: "TypeError: Failed to fetch" } };
      return { error: null };
    },
  };
  return { sb: sb as unknown as SupabaseClient, tercatat };
}

describe("antrean transaksi", () => {
  beforeEach(() => { pasangLS(); });
  it("jawaban server hilang di jalan: kiriman ulang memakai id yang sama", async () => {
    const { sb, tercatat } = server({ putusSetelahSimpan: 1 });
    const x = catatan("1");
    await expect(kirimTransaksi(sb, x)).rejects.toMatchObject({ message: expect.stringContaining("fetch") });
    tambahTertunda(x);
    expect(await sinkronAntrean(sb)).toBe(1);
    expect(tercatat.size).toBe(1);
    expect(daftarTertunda()).toEqual([]);
  });
  it("transaksi baru yang masuk saat antrean sedang dikirim tidak ikut terhapus", async () => {
    tambahTertunda(catatan("1"));
    let sekali = true;
    const { sb } = server({ saatKirim: () => { if (sekali) { sekali = false; tambahTertunda(catatan("2")); } } });
    await sinkronAntrean(sb);
    expect(daftarTertunda().map((x) => x.id)).toEqual([catatan("2").id]);
  });
  it("milik akun lain di HP yang sama tidak dikirim dan tidak tampil", async () => {
    tambahTertunda(catatan("9", { uid: "u2" }));
    const { sb, tercatat } = server();
    expect(await sinkronAntrean(sb)).toBe(0);
    expect(tercatat.size).toBe(0);
    expect(tertundaUntuk("2026-12-23", "u1")).toEqual([]);
    simpanMenuCache([], "u2");
    expect(bacaMenuCache("u1")).toBeNull();
  });
  it("penyimpanan HP penuh dilaporkan, bukan dianggap tersimpan", () => {
    pasangLS(true);
    expect(tambahTertunda(catatan("1"))).toBe(false);
  });
  it("antrean dari versi app sebelumnya tetap terkirim", () => {
    const m = pasangLS();
    m.set("ws_antre_jualan", JSON.stringify([{ tgl: "2026-12-22", tambah: { a: 3, b: 0 }, menu: [{ id: "a", nama: "Risol", harga: 5000, modal: 2000 }], waktu: 1, uid: "u1" }]));
    const d = daftarTertunda();
    expect(d).toHaveLength(1);
    expect(d[0].items).toEqual([{ menu_id: "a", nama: "Risol", jumlah: 3, harga: 5000, modal: 2000 }]);
    expect(m.has("ws_antre_jualan")).toBe(false);
    expect(daftarTertunda()[0].id).toBe(d[0].id); // id tidak berubah saat dibaca lagi
    expect(dariCatatanLama({ tgl: "2026-12-22", tambah: {}, menu: [], waktu: 1 }, "x").items).toEqual([]);
  });
  it("database lama: id baris tetap untuk transaksi yang sama, dan 23505 berarti sudah tersimpan", async () => {
    const x = catatan("1", { items: [item("a", 1), item("b", 2), item("c", 0)] });
    const b = barisTransaksi(x);
    expect(b).toHaveLength(2);
    expect(new Set(b.map((r) => r.id)).size).toBe(2);
    expect(barisTransaksi(x)).toEqual(b);
    for (const r of b) expect(r.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    const sb = { rpc: async () => ({ error: { code: "PGRST202", message: "x" } }), from: () => ({ insert: async () => ({ error: { code: "23505", message: "duplicate" } }) }) } as unknown as SupabaseClient;
    await expect(kirimTransaksi(sb, x)).resolves.toBeUndefined();
  });
});

describe("ringkasan kasir", () => {
  it("memakai harga saat terjual dan ikut menghitung menu yang sudah dihapus", () => {
    const h = gabungHari(gabungHari(HARI_KOSONG, [item("a", 2, 5000), item(null, 1, 10000, 4000)]), [item("a", 1, 6000)]);
    expect(h).toEqual({ qty: { a: 3 }, omzet: 26000, modal: 10000, porsi: 4 });
    expect(HARI_KOSONG.qty).toEqual({});
  });
  it("yang dibatalkan tidak dihitung, selisih laci benar", () => {
    const r = ringkasMetode([{ metode: "tunai", total: 10000, dibatalkan: null }, { metode: "tunai", total: 7000, dibatalkan: "2026-12-23" }, { metode: "qris", total: 5000, dibatalkan: null }]);
    expect(r.tunai).toEqual({ total: 10000, kali: 1 });
    expect(r.qris.total).toBe(5000);
    expect(hitungLaci(50000, r.tunai.total, 58000)).toEqual({ seharusnya: 60000, selisih: -2000 });
  });
  it("struk memuat total dan kembalian hanya untuk tunai", () => {
    const items = [item("a", 2)];
    const t = { waktu: "2026-12-23T03:00:00Z", items, total: totalTransaksi(items), diterima: 20000 };
    const tunai = teksStruk({ ...t, metode: "tunai" }, "Dapur Bu Sri");
    expect(tunai).toContain("*Dapur Bu Sri*");
    expect(tunai).toMatch(/kembali Rp10\.000/);
    expect(teksStruk({ ...t, metode: "qris" })).not.toContain("kembali");
  });
});

describe("laporan", () => {
  const j = (tanggal: string, jumlah: number) => ({ tanggal, jumlah, harga: 1000, modal: 400 });
  it("uang masuk per hari lengkap satu bulan", () => {
    const d = perHari([j("2026-02-01", 2), j("2026-02-01", 1), j("2026-02-28", 1), j("2026-03-01", 9)], "2026-02");
    expect(d).toHaveLength(28);
    expect(d[0]).toEqual({ tanggal: "2026-02-01", omzet: 3000, untung: 1800 });
    expect(d[27].omzet).toBe(1000);
  });
  it("bulan berjalan dibandingkan dengan tanggal yang sama", () => {
    const lalu = [j("2026-11-05", 10), j("2026-11-20", 90)];
    expect(bandingBulanLalu(12000, lalu, "2026-12", "2026-12-10")).toEqual({ dulu: 10000, persen: 20, sampai: 10 });
    expect(bandingBulanLalu(50000, lalu, "2026-12", "2027-01-03")).toEqual({ dulu: 100000, persen: -50, sampai: null });
    expect(bandingBulanLalu(1000, [], "2026-12", "2026-12-10")).toBeNull();
  });
  it("batas sumbu grafik bulat dan tidak lebih kecil dari data", () => {
    expect([0, 1, 7, 1100, 230000, 1e6].map(batasSumbu)).toEqual([1, 1, 8, 1500, 300000, 1e6]);
  });
});

describe("perlu dikerjakan", () => {
  const p = (ambil_tgl: string, status: "baru" | "selesai", total = 100, dibayar = 100) => ({ ambil_tgl, status, total, dibayar });
  it("kosong bila tidak ada yang menunggu", () => {
    expect(hitungTugas([p("2026-12-25", "baru", 100, 0), p("2026-12-01", "selesai")], [{ nama: "Gula", jumlah: 5, batas: 1 }], "2026-12-23")).toEqual([]);
  });
  it("pesanan, stok, dan tagihan", () => {
    const t = hitungTugas([p("2026-12-23", "baru"), p("2026-12-20", "baru"), p("2026-12-20", "selesai", 50000, 20000)], [{ nama: "Gula", jumlah: 0, batas: 1 }, { nama: "Telur", jumlah: 1, batas: 3 }], "2026-12-23");
    expect(t.map((x) => x.judul)).toEqual(["1 pesanan diambil hari ini", "2 bahan hampir habis", "Rp30.000 belum dibayar"]);
    expect(t[0].mendesak).toBe(true);
  });
});

describe("cadangan data", () => {
  it("rincian HPP satu baris per bahan, resep kosong tetap ada", () => {
    const l = keLembar(TABEL_CADANGAN.find((x) => x.nama === "Hitungan HPP")!, [{ nama: "Risol", porsi: 20, items: [{ nama: "Terigu", pakai: 250 }, { nama: "Sosis", pakai: 10 }] }, { nama: "Kosong", items: [] }]);
    expect(l.baris).toHaveLength(4);
    expect(l.baris[1].slice(0, 2)).toEqual(["Risol", 20]);
    expect(l.baris[2][4]).toBe("Sosis");
  });
  it("berkas xlsx berbentuk zip dan teks pengguna diamankan", () => {
    const b = buatXlsx([{ nama: "A/B", baris: [["Nama", "Jumlah"], ['<b>&"=1+1', 3]] }]);
    const s = new TextDecoder().decode(b);
    expect([b[0], b[1]]).toEqual([0x50, 0x4b]);
    expect(s).toContain("&lt;b&gt;&amp;&quot;=1+1");
    expect(s).toContain('name="A B"');
    expect(s).toContain("<v>3</v>");
  });
});
