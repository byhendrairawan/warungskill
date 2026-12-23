// Uji regresi audit rilis 23 Des 2026
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { kirimTransaksi } from "@/lib/antrean";
import { hapusSesi } from "@/lib/db";
import { sisaDetik } from "@/lib/resep-alat";
import { salinTeks } from "@/lib/salin";
import { nomorWa } from "@/lib/wa";

type Galat = { code?: string; message: string } | null;
type Baris = Record<string, unknown>;

/** Database palsu: menyimpan baris per tabel, dan bisa dibuat gagal pada langkah tertentu */
function buatDb() {
  const tabel: Record<string, Baris[]> = { pembelian_log: [], lisensi: [] };
  const gagal: { cocok: (aksi: string, t: string, b?: Baris) => boolean; galat: Galat }[] = [];
  const cekGagal = (aksi: string, t: string, b?: Baris) => gagal.find((g) => g.cocok(aksi, t, b))?.galat ?? null;
  const from = (t: string) => ({
    select: () => {
      const saring: [string, unknown][] = [];
      const q = {
        eq: (k: string, v: unknown) => (saring.push([k, v]), q),
        order: () => q,
        limit: () => q,
        maybeSingle: async () => {
          const error = cekGagal("select", t);
          return error ? { data: null, error } : { data: tabel[t].filter((b) => saring.every(([k, v]) => b[k] === v)).at(-1) ?? null, error: null };
        },
      };
      return q;
    },
    insert: async (b: Baris) => {
      const error = cekGagal("insert", t, b);
      if (error) return { error };
      if (b.event_id && tabel[t].some((x) => x.event_id === b.event_id)) return { error: { code: "23505", message: "duplicate" } };
      tabel[t].push({ status: "aktif", ...b });
      return { error: null };
    },
  });
  return { tabel, gagal, sv: { from, auth: { admin: { inviteUserByEmail: async () => ({ error: null }) } } } };
}

const palsu = vi.hoisted(() => ({ sv: null as unknown }));
vi.mock("@/lib/server-admin", async (asli) => ({ ...(await asli<object>()), klienServis: () => palsu.sv }));

describe("webhook pembayaran saat database terganggu", () => {
  const RAHASIA = "rahasia-uji";
  const PUTUS = { code: "57P01", message: "terminating connection" };
  const data = { id: "psn-1", order_id: "ORD1", customer: { name: "Rina", email: "rina@contoh.id", phone: "0812345678" } };
  const dibuat = { event: "order.created", unique_id: "ev-1", data: { ...data, payment_status: "unpaid", orderlines: [{ variant_unique_id: "var-app" }] } };
  const dibayar = { event: "payment.received", unique_id: "ev-2", timestamp: new Date().toISOString(), data: { ...data, payment_status: "paid" } };
  let POST: (r: Request) => Promise<Response>;
  const kirim = (b: object) => {
    const teks = JSON.stringify(b);
    return POST(new Request("https://app.contoh.id/api/pembayaran", { method: "POST", body: teks, headers: { "x-scalev-hmac-sha256": createHmac("sha256", RAHASIA).update(teks).digest("base64") } }));
  };
  beforeEach(async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://contoh.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("SCALEV_SIGNING_SECRET", RAHASIA);
    vi.stubEnv("SCALEV_VARIANT_IDS", "var-app");
    vi.stubEnv("WEBHOOK_PEMBAYARAN_TOKEN", "token-uji-yang-panjang");
    vi.spyOn(console, "error").mockImplementation(() => {});
    ({ POST } = await import("@/app/api/pembayaran/route"));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("jalur normal: pesanan dicatat, dibayar, lisensi dibuat, kiriman ulang diabaikan", async () => {
    const d = buatDb();
    palsu.sv = d.sv;
    expect((await kirim(dibuat)).status).toBe(200);
    expect(await (await kirim(dibayar)).json()).toMatchObject({ hasil: "lisensi dibuat + email terkirim" });
    expect(d.tabel.lisensi).toHaveLength(1);
    expect(await (await kirim(dibayar)).json()).toMatchObject({ hasil: "duplikat" });
    expect(d.tabel.lisensi).toHaveLength(1);
  });

  it("order.created yang gagal dicatat dijawab 503 supaya dikirim ulang", async () => {
    const d = buatDb();
    palsu.sv = d.sv;
    d.gagal.push({ cocok: (a, t) => a === "insert" && t === "pembelian_log", galat: PUTUS });
    expect((await kirim(dibuat)).status).toBe(503);
    d.gagal.length = 0;
    expect((await kirim(dibuat)).status).toBe(200);
    expect(d.tabel.pembelian_log).toHaveLength(1);
  });

  it("lisensi gagal dibuat: event TIDAK dicatat, kiriman ulang berhasil memberi akses", async () => {
    const d = buatDb();
    palsu.sv = d.sv;
    await kirim(dibuat);
    d.gagal.push({ cocok: (a, t) => a === "insert" && t === "lisensi", galat: PUTUS });
    expect((await kirim(dibayar)).status).toBe(503);
    expect(d.tabel.pembelian_log.some((b) => b.event_id === "ev-2")).toBe(false);
    d.gagal.length = 0;
    expect((await kirim(dibayar)).status).toBe(200);
    expect(d.tabel.lisensi).toHaveLength(1);
  });

  it("lisensi dibuat tapi catatan gagal: kiriman ulang tidak membuat lisensi kedua", async () => {
    const d = buatDb();
    palsu.sv = d.sv;
    await kirim(dibuat);
    d.gagal.push({ cocok: (a, t, b) => a === "insert" && t === "pembelian_log" && b?.event_id === "ev-2", galat: PUTUS });
    expect((await kirim(dibayar)).status).toBe(503);
    d.gagal.length = 0;
    expect((await kirim(dibayar)).status).toBe(200);
    expect(d.tabel.lisensi).toHaveLength(1);
  });

  it("data yang ditolak permanen dicatat untuk dicek admin, bukan diulang terus", async () => {
    const d = buatDb();
    palsu.sv = d.sv;
    await kirim(dibuat);
    d.gagal.push({ cocok: (a, t) => a === "insert" && t === "lisensi", galat: { code: "23514", message: "check" } });
    expect((await kirim(dibayar)).status).toBe(200);
    expect(d.tabel.pembelian_log.at(-1)?.hasil).toBe("gagal: check");
  });

  it("gagal membaca database tidak dianggap 'belum pernah dicatat'", async () => {
    const d = buatDb();
    palsu.sv = d.sv;
    d.gagal.push({ cocok: (a) => a === "select", galat: PUTUS });
    expect((await kirim(dibuat)).status).toBe(503);
  });

  it("jalur token: gangguan 503, token salah 401", async () => {
    const d = buatDb();
    palsu.sv = d.sv;
    d.gagal.push({ cocok: (a, t) => a === "insert" && t === "pembelian_log", galat: PUTUS });
    const minta = (token: string) => POST(new Request(`https://app.contoh.id/api/pembayaran?token=${token}`, { method: "POST", body: "{}" }));
    expect((await minta("token-uji-yang-panjang")).status).toBe(503);
    expect((await minta("salah")).status).toBe(401);
  });
});

describe("transaksi offline dengan menu yang sudah dihapus", () => {
  const punya = "11111111-0000-4000-8000-000000000001", hilang = "11111111-0000-4000-8000-000000000002";
  const trx = { id: "22222222-0000-4000-8000-00000000000a", tanggal: "2026-12-23", waktu: "2026-12-23T03:00:00.000Z", metode: "tunai" as const, diterima: null, items: [punya, hilang].map((menu_id) => ({ menu_id, nama: "M", jumlah: 1, harga: 5000, modal: 2000 })) };
  const server = (galatKedua: Galat = null) => {
    const kiriman: Baris[][] = [];
    const sb = {
      rpc: async () => ({ error: { code: "PGRST202", message: "tidak ada" } }),
      from: (t: string) => t === "menu"
        ? { select: () => ({ in: async () => ({ data: [{ id: punya }], error: null }) }) }
        : { insert: async (b: Baris[]) => (kiriman.push(b), { error: kiriman.length > 1 ? galatKedua : b.some((x) => x.menu_id === hilang) ? { code: "P0001", message: "menu tidak valid" } : null }) },
    };
    return { kiriman, sb: sb as unknown as SupabaseClient };
  };
  it("tetap tersimpan tanpa kaitan menu, menu lain tidak berubah, id baris sama", async () => {
    const { kiriman, sb } = server();
    await kirimTransaksi(sb, trx);
    expect(kiriman).toHaveLength(2);
    expect(kiriman[1].map((b) => b.menu_id)).toEqual([punya, null]);
    expect(kiriman[1].map((b) => b.id)).toEqual(kiriman[0].map((b) => b.id));
  });
  it("galat lain tetap dilempar supaya tidak hilang dari antrean", async () => {
    await expect(kirimTransaksi(server({ code: "57P01", message: "putus" }).sb, trx)).rejects.toMatchObject({ code: "57P01" });
  });
});

describe("salin teks", () => {
  afterEach(() => vi.unstubAllGlobals());
  const dokumen = (hasil: boolean) => {
    const el = { value: "", style: {}, select() {}, setSelectionRange() {}, remove: vi.fn() };
    vi.stubGlobal("document", { activeElement: null, createElement: () => el, body: { appendChild() {} }, execCommand: () => hasil });
    return el;
  };
  it("memakai clipboard bila ada", async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await salinTeks("halo")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("halo");
  });
  it("tanpa clipboard (browser Instagram): cara cadangan, elemen sementara dibersihkan", async () => {
    vi.stubGlobal("navigator", {});
    const el = dokumen(true);
    expect(await salinTeks("halo")).toBe(true);
    expect(el.value).toBe("halo");
    expect(el.remove).toHaveBeenCalled();
  });
  it("gagal semua: false, tidak melempar galat", async () => {
    vi.stubGlobal("navigator", {});
    dokumen(false);
    expect(await salinTeks("halo")).toBe(false);
  });
});

describe("lain-lain", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("timer masak dihitung dari jam selesai", () => {
    expect(sisaDetik(100_000, 40_000)).toBe(60);
    expect(sisaDetik(100_000, 99_999)).toBe(1);
    expect(sisaDetik(100_000, 500_000)).toBe(0); // layar mati lama
  });
  it("nomor WA toko selalu berformat 62", () => {
    expect(["0812-3456-7890", "81234567890", "+62 812 3456 7890"].map(nomorWa)).toEqual(Array(3).fill("6281234567890"));
    expect(nomorWa("0812")).toBe("");
  });
  it("hapusSesi hanya membuang cookie sesi Supabase", () => {
    const tulis: string[] = [];
    vi.stubGlobal("document", { get cookie() { return "sb-abc-auth-token.0=x; tema=1; sb-abc-auth-token.1=y"; }, set cookie(v: string) { tulis.push(v.split("=")[0]); } });
    hapusSesi();
    expect(tulis).toEqual(["sb-abc-auth-token.0", "sb-abc-auth-token.1"]);
  });
  it("service worker tidak menyimpan halaman bertoken", () => {
    const sw = readFileSync("public/sw.js", "utf8");
    const rahasia = new Function("url", `return (${sw.match(/const rahasia = (\(url\) => .*);/)![1]})(url)`) as (u: URL) => boolean;
    const u = (p: string) => new URL(p, "https://a.id");
    expect(["/masuk/sandi?token_hash=x", "/pembayaran/berhasil", "/?code=abc"].map((p) => rahasia(u(p)))).toEqual([true, true, true]);
    expect(["/", "/resep/risol-mayo", "/jualan?tgl=2026-12-01"].map((p) => rahasia(u(p)))).toEqual([false, false, false]);
  });
});
