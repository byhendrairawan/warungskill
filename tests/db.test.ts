import { describe, expect, it, vi } from "vitest";

// Tiruan Supabase: tabel berisi 2.345 baris, tiap permintaan maks 1.000 baris (seperti Supabase asli)
const BARIS = Array.from({ length: 2345 }, (_, i) => ({ id: i }));
let gagalDi: number | null = null;
vi.mock("@supabase/ssr", () => ({
  createBrowserClient: () => ({
    from: () => ({
      select: () => ({
        range: async (dari: number, sampai: number) =>
          gagalDi !== null && dari >= gagalDi ? { data: null, error: { message: "boom", code: "XX000" } } : { data: BARIS.slice(dari, Math.min(sampai + 1, dari + 1000)), error: null },
        then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: null, error: { message: "ditolak", code: "42501" } }).then(ok),
      }),
    }),
  }),
}));

import { ambil, ambilSemua } from "@/lib/db";

describe("ambilSemua", () => {
  it("mengambil semua baris lewat beberapa halaman (tidak terpotong di 1.000)", async () => {
    gagalDi = null;
    const semua = await ambilSemua<{ id: number }>((sb) => sb.from("penjualan").select("*"));
    expect(semua.length).toBe(2345);
    expect(semua.at(-1)?.id).toBe(2344);
  });

  it("melempar error bila salah satu halaman gagal (bukan data setengah)", async () => {
    gagalDi = 1000;
    await expect(ambilSemua((sb) => sb.from("penjualan").select("*"))).rejects.toMatchObject({ message: "boom" });
  });
});

describe("ambil", () => {
  it("melempar error Supabase, bukan mengembalikan data kosong", async () => {
    await expect(ambil((sb) => sb.from("hpp").select("*"))).rejects.toMatchObject({ code: "42501" });
  });
});
