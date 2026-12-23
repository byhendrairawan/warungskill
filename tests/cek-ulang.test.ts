// Uji untuk perbaikan dari pengecekan ulang 2026-12-05
import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { antriJualan, kirimTransaksi } from "@/lib/antrean";
import { RESEP } from "@/data/resep";
import { hitungResep } from "@/lib/hitung";
import { KELOMPOK } from "@/lib/analisis-menu";

/** Supabase palsu untuk tabel penjualan, dengan jeda acak supaya urutan jawaban bisa tertukar */
function sbPalsu() {
  let rows: { id: string; menu_id: string; tanggal: string; jumlah: number }[] = [];
  let n = 0;
  const jeda = () => new Promise((r) => setTimeout(r, Math.random() * 15));
  const sb = {
    rpc: async () => ({ error: { code: "PGRST202", message: "Could not find the function" } }), // database lama: fungsi belum dipasang
    from: () => ({
      select: () => {
        const q = { _tgl: "", _in: null as string[] | null };
        const hasil = async () => { await jeda(); return { data: rows.filter((r) => r.tanggal === q._tgl && (!q._in || q._in.includes(r.menu_id))).map((r) => ({ ...r })), error: null }; };
        const o = {
          eq: (_: string, v: string) => { q._tgl = v; return o; },
          in: (_: string, v: string[]) => { q._in = v; return o; },
          then: (ok: (x: unknown) => unknown, gagal?: (e: unknown) => unknown) => hasil().then(ok, gagal),
        };
        return o;
      },
      insert: async (baru: { menu_id: string; tanggal: string; jumlah: number }[]) => { await jeda(); rows.push(...baru.map((r) => ({ ...r, id: "r" + n++ }))); return { error: null }; },
      delete: () => ({ in: async (_: string, ids: string[]) => { await jeda(); rows = rows.filter((r) => !ids.includes(r.id)); return { error: null }; } }),
    }),
  } as unknown as SupabaseClient;
  return { sb, total: (id: string) => rows.filter((r) => r.menu_id === id).reduce((s, r) => s + r.jumlah, 0) };
}

describe("catat jualan beruntun", () => {
  it("lima transaksi kasir sekaligus tetap terhitung tepat lima", async () => {
    const { sb, total } = sbPalsu();
    await Promise.all(Array.from({ length: 5 }, (_, i) => kirimTransaksi(sb, { id: `0000000${i}-0000-4000-8000-000000000000`, tanggal: "2026-12-05", waktu: "2026-12-05T03:00:00Z", items: [{ menu_id: "a", nama: "A", jumlah: 1, harga: 5000, modal: 2000 }], metode: "tunai", diterima: null })));
    expect(total("a")).toBe(5);
  });
  it("antrean tetap jalan walau satu tugas gagal", async () => {
    const urutan: number[] = [];
    const a = antriJualan(async () => { throw new Error("x"); });
    const b = antriJualan(async () => { urutan.push(2); return 2; });
    await expect(a).rejects.toThrow("x");
    await expect(b).resolves.toBe(2);
    expect(urutan).toEqual([2]);
  });
});

describe("data resep masuk akal", () => {
  it("kaldu sapi memakai tulang, bukan daging, dan harganya wajar", () => {
    const r = RESEP.find((x) => x.slug === "kaldu-daging-sapi")!;
    expect(r.bahan.some(([k]) => k === "tulang-sapi")).toBe(true);
    expect(r.hargaJual).toBeLessThan(60000);
    expect(hitungResep(r).untungPerPorsi).toBeGreaterThan(0);
  });
});

describe("warna analisis menu", () => {
  it("cukup kontras di atas putih (WCAG AA, >= 4.5)", () => {
    const L = (h: string) => {
      const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    for (const k of Object.values(KELOMPOK)) expect(1.05 / (L(k.warna) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});
