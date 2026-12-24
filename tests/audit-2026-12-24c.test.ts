import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { daftarTertunda, menuBerubah } from "@/lib/antrean";
import { catatKasbon } from "@/lib/kasbon";
import { kemampuanBayar, ringkasBulanan } from "@/lib/laporan-kur";
import type { Penjualan } from "@/lib/menu";
import type { Pesanan } from "@/lib/pesanan";
import { ubahStok } from "@/lib/stok";
import { selesaikanPesanan } from "@/lib/tutup-pesanan";

type Baris = Record<string, unknown> & { id: string };
/** Supabase tiruan: tabel di memori, syarat eq benar-benar dipakai, fungsi catat_transaksi mengabaikan id yang sudah ada */
function tiruan(tabel: Record<string, Baris[]>) {
  const jual = new Map<string, unknown>();
  const kendali = { rpc: null as null | { message: string }, sebelumTulis: null as null | (() => void) };
  const from = (t: string) => {
    let aksi: "baca" | "ubah" | "hapus" | "simpan" = "baca", isi: Record<string, unknown> = {};
    const syarat: [string, unknown][] = [];
    const jalan = () => {
      if (aksi !== "baca") {
        kendali.sebelumTulis?.();
        kendali.sebelumTulis = null;
      }
      const d = (tabel[t] ??= []);
      if (aksi === "simpan") {
        const ada = d.find((x) => x.id === isi.id);
        if (ada) Object.assign(ada, isi);
        else d.push(isi as Baris);
        return { data: [isi], error: null };
      }
      const cocok = d.filter((x) => syarat.every(([k, v]) => x[k] === v));
      if (aksi === "ubah") cocok.forEach((x) => Object.assign(x, isi));
      if (aksi === "hapus") tabel[t] = d.filter((x) => !cocok.includes(x));
      return { data: cocok.map((x) => ({ ...x })), error: null };
    };
    const q = {
      select: () => q,
      eq: (k: string, v: unknown) => (syarat.push([k, v]), q),
      update: (x: Record<string, unknown>) => ((aksi = "ubah"), (isi = x), q),
      upsert: (x: Record<string, unknown>) => ((aksi = "simpan"), (isi = x), q),
      delete: () => ((aksi = "hapus"), q),
      maybeSingle: async () => ({ data: jalan().data[0] ?? null, error: null }),
      then: (ok: (v: unknown) => unknown) => Promise.resolve(jalan()).then(ok),
    };
    return q;
  };
  const rpc = async (_: string, a: { p_id: string; p_items: unknown }) => {
    if (kendali.rpc) return { error: kendali.rpc };
    if (!jual.has(a.p_id)) jual.set(a.p_id, a.p_items);
    return { error: null };
  };
  return { sb: { from, rpc } as unknown as SupabaseClient, tabel, jual, kendali };
}

beforeEach(() => {
  const isi = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => isi.get(k) ?? null, setItem: (k: string, v: string) => void isi.set(k, v), removeItem: (k: string) => void isi.delete(k) });
});

const PUTUS = { message: "Failed to fetch" };
const DITOLAK = { message: "menu tidak valid" };
const item = { menu_id: "m1", nama: "Bakso", jumlah: 2, harga: 10000, modal: 6000 };
const pesanan = (x: Partial<Pesanan> = {}) => ({ id: "p1", pelanggan_id: null, nama: "Bu Rina", wa: null, ambil_tgl: "2026-12-24", ambil_jam: null, items: [item], total: 20000, dibayar: 5000, status: "baru", catatan: null, dicatat: false, ...x }) as Pesanan;
const pilihan = { lunas: false, tanggal: "2026-12-24", uid: "u1", menuAda: ["m1"] };

describe("rekap harian", () => {
  it("hanya mengirim menu yang angkanya diubah", () => {
    const menu = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(menuBerubah(menu, { a: 5, b: 3 }, { a: 5, b: 2 }).map((m) => m.id)).toEqual(["b"]);
    expect(menuBerubah(menu, { a: 0 }, { a: 4 }).map((m) => m.id)).toEqual(["a"]);
    expect(menuBerubah(menu, {}, {})).toEqual([]);
  });
});

describe("menyelesaikan pesanan", () => {
  const siap = (x: Partial<Pesanan> = {}) => tiruan({ pesanan: [pesanan(x) as unknown as Baris] });
  it("menandai selesai dan mencatat jualan", async () => {
    const t = siap();
    expect(await selesaikanPesanan(t.sb, pesanan(), { ...pilihan, lunas: true })).toMatchObject({ hasil: "terkirim", pesanan: { status: "selesai", dibayar: 20000 } });
    expect(t.jual.size).toBe(1);
  });
  it("sinyal putus setelah ditandai: jualannya masuk antrean, tidak hilang", async () => {
    const t = siap();
    t.kendali.rpc = PUTUS;
    expect(await selesaikanPesanan(t.sb, pesanan(), pilihan)).toMatchObject({ hasil: "antre" });
    expect(t.tabel.pesanan[0]).toMatchObject({ status: "selesai", dicatat: true });
    expect(daftarTertunda()).toMatchObject([{ id: "p1", metode: "pesanan", uid: "u1", items: [item] }]);
  });
  it("ditolak server: tandanya dikembalikan", async () => {
    const t = siap();
    t.kendali.rpc = DITOLAK;
    await expect(selesaikanPesanan(t.sb, pesanan(), { ...pilihan, lunas: true })).rejects.toEqual(DITOLAK);
    expect(t.tabel.pesanan[0]).toMatchObject({ status: "baru", dicatat: false, dibayar: 5000 });
    expect(daftarTertunda()).toEqual([]);
  });
  it("sudah ditandai tapi jualannya belum sampai: dicatat, dan tetap sekali bila diulang", async () => {
    const t = siap({ status: "selesai", dicatat: true });
    await selesaikanPesanan(t.sb, pesanan(), pilihan);
    await selesaikanPesanan(t.sb, pesanan(), pilihan);
    expect([...t.jual.keys()]).toEqual(["p1"]);
  });
  it("dibatalkan, diubah, atau dihapus di HP lain: tidak ada yang tercatat", async () => {
    for (const t of [siap({ status: "batal" }), siap({ total: 50000 }), tiruan({ pesanan: [] })]) {
      expect(await selesaikanPesanan(t.sb, pesanan(), { ...pilihan, lunas: true })).toEqual({ hasil: "berubah" });
      expect(t.jual.size).toBe(0);
    }
  });
});

describe("kasbon", () => {
  const x = { id: "k1", tanggal: "2026-12-24", waktu: "2026-12-24T03:00:00Z", items: [item], uid: "u1" };
  const orang = { nama: "Bu Rina", wa: null, pelanggan_id: null };
  it("sinyal putus: utang tetap tercatat, jualannya menunggu di HP", async () => {
    const t = tiruan({});
    t.kendali.rpc = PUTUS;
    expect(await catatKasbon(t.sb, x, orang, 0)).toBe("antre");
    expect(t.tabel.pesanan).toHaveLength(1);
    expect(daftarTertunda().map((d) => d.id)).toEqual(["k1"]);
  });
  it("dicoba ulang dengan isian lain: tetap satu utang, isian terakhir yang berlaku", async () => {
    const t = tiruan({});
    await catatKasbon(t.sb, x, orang, 0);
    await catatKasbon(t.sb, x, orang, 5000);
    expect(t.tabel.pesanan).toMatchObject([{ id: "k1", dibayar: 5000 }]);
    expect(t.jual.size).toBe(1);
  });
});

describe("stok dari dua HP", () => {
  const stok = (jumlah: number) => tiruan({ stok_bahan: [{ id: "s", jumlah }] });
  it("selisih dipasang di atas angka terbaru, tidak menimpa", async () => {
    expect(await ubahStok(stok(5).sb, "s", 5, 0.5)).toBe(5.5);
    expect(await ubahStok(stok(12).sb, "s", 5, -2)).toBe(10);
    const t = stok(5);
    t.kendali.sebelumTulis = () => void (t.tabel.stok_bahan[0].jumlah = 6); // HP lain menulis tepat sebelum kita
    expect(await ubahStok(t.sb, "s", 5, 1)).toBe(7);
  });
  it("percobaan ulang tidak menambah dua kali", async () => {
    expect(await ubahStok(stok(8).sb, "s", 5, 3, true)).toBe(8);
    expect(await ubahStok(stok(8).sb, "s", 5, 3)).toBe(11);
  });
  it("tidak minus, dan bahan yang sudah dihapus memberi kabar", async () => {
    expect(await ubahStok(stok(1).sb, "s", 1, -3)).toBe(0);
    await expect(ubahStok(tiruan({}).sb, "s", 1, 1)).rejects.toThrow("sudah dihapus");
  });
});

describe("laporan KUR", () => {
  const jual = [{ id: "1", menu_id: "m", nama_menu: "Risol", tanggal: "2026-11-02", jumlah: 1000, harga: 10000, modal: 6000 }] as Penjualan[];
  it("bulan tanpa catatan pengeluaran memakai modal, bukan menganggap semua omzet sebagai laba", () => {
    const b = ringkasBulanan(jual, [], ["2026-10", "2026-11"]);
    expect(b[1]).toMatchObject({ omzet: 10_000_000, keluar: 6_000_000, laba: 4_000_000, taksiran: true });
    expect(b[0].taksiran).toBe(false);
    expect(kemampuanBayar(b).labaRata).toBe(4_000_000);
  });
  it("pengeluaran yang dicatat tetap dipakai apa adanya", () => {
    expect(ringkasBulanan(jual, [{ id: "k", tanggal: "2026-11-05", kategori: "gas", keterangan: null, jumlah: 100000 }], ["2026-11"])[0]).toMatchObject({ keluar: 100000, taksiran: false });
  });
});
