import { describe, expect, it, vi } from "vitest";
import { bersihkanLaporan, buatKode, galatBising, samarkan } from "@/lib/laporan-galat";
import { buatPembatas } from "@/lib/batas-laju";
import { pesanGalat } from "@/lib/galat";

describe("laporan galat", () => {
  it("kode laporan 6 huruf tanpa huruf yang mirip", () => {
    for (let i = 0; i < 50; i++) expect(buatKode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });

  it("menyamarkan token, email, dan nomor HP", () => {
    const s = samarkan("gagal eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc untuk budi@contoh.com 081234567890 ?apikey=rahasia");
    expect(s).not.toMatch(/eyJ|budi@|081234567890|rahasia/);
    expect(s).toContain("[token]");
    expect(s).toContain("[email]");
    expect(s).toContain("[nomor]");
  });

  it("menolak laporan tanpa kode/pesan yang sah", () => {
    expect(bersihkanLaporan(null)).toBeNull();
    expect(bersihkanLaporan({ kode: "abc", pesan: "x" })).toBeNull();
    expect(bersihkanLaporan({ kode: "ABCDEF", pesan: "   " })).toBeNull();
  });

  it("memotong isi panjang dan membuang query dari url", () => {
    const l = bersihkanLaporan({ kode: "ABCDEF", pesan: "x".repeat(5000), url: "/jualan?email=a@b.com#x", sumber: "muat<script>", digest: "12/34" })!;
    expect(l.pesan.length).toBe(500);
    expect(l.url).toBe("/jualan");
    expect(l.sumber).toBe("muatscript");
    expect(l.digest).toBe("1234");
    expect(bersihkanLaporan({ kode: "ABCDEF", pesan: "x", url: "https://jahat.com/a" })!.url).toBe("");
  });

  it("mengabaikan error jaringan & ekstensi browser", () => {
    expect(galatBising("TypeError: Failed to fetch")).toBe(true);
    expect(galatBising("ResizeObserver loop completed with undelivered notifications.")).toBe(true);
    expect(galatBising("x is undefined", "at chrome-extension://abc/x.js")).toBe(true);
    expect(galatBising("TypeError: Cannot read properties of undefined (reading 'map')")).toBe(false);
  });
});

describe("pesan galat untuk pengguna", () => {
  it("isian kepanjangan dijelaskan, bukan pesan umum", () => {
    expect(pesanGalat({ code: "23514", message: "new row violates check constraint" })).toMatch(/terlalu panjang/);
  });
});

describe("pembatas laju", () => {
  it("menolak setelah batas lalu mengizinkan lagi setelah jendela lewat", () => {
    const boleh = buatPembatas(2, 1000);
    expect(boleh("a", 0)).toBe(true);
    expect(boleh("a", 10)).toBe(true);
    expect(boleh("a", 20)).toBe(false);
    expect(boleh("b", 20)).toBe(true);
    expect(boleh("a", 1500)).toBe(true);
  });
});

describe("API laporan galat", () => {
  const kirim = async (body: unknown, headers: Record<string, string> = {}) => {
    const { POST } = await import("@/app/api/galat/route");
    return POST(new Request("https://warungskill.vercel.app/api/galat", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) }));
  };

  it("mencatat laporan sah sebagai satu baris JSON", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await kirim({ kode: "ABCDEF", pesan: "TypeError: x", sumber: "halaman", url: "/hpp" }, { "x-forwarded-for": "1.1.1.1" });
    expect(r.status).toBe(204);
    const baris = JSON.parse(String(log.mock.calls.at(-1)?.[0]));
    expect(baris).toMatchObject({ tipe: "galat-klien", kode: "ABCDEF", url: "/hpp" });
    log.mockRestore();
  });

  it("menolak asal lain, isi rusak, dan banjir laporan", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await kirim({ kode: "ABCDEF", pesan: "x" }, { origin: "https://jahat.com" })).status).toBe(403);
    expect((await kirim("{rusak", { "x-forwarded-for": "2.2.2.2" })).status).toBe(400);
    let terakhir = 0;
    for (let i = 0; i < 35; i++) terakhir = (await kirim({ kode: "ABCDEF", pesan: "x" }, { "x-forwarded-for": "3.3.3.3" })).status;
    expect(terakhir).toBe(429);
    log.mockRestore();
  });
});
