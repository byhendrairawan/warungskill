// Refund di Scalev mencabut akses (keputusan Hendra, 23 Des 2026)
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tambahCatatanRefund, tandaRefund, tanpaCatatanRefund } from "@/lib/scalev";

type Baris = Record<string, unknown>;
const RAHASIA = "rahasia-uji";

function buatDb() {
  const tabel: Record<string, Baris[]> = { pembelian_log: [], lisensi: [] };
  const putus = { aktif: "" };
  const galat = (aksi: string, t: string) => (putus.aktif === `${aksi}:${t}` ? { code: "57P01", message: "terminating connection" } : null);
  const from = (t: string) => ({
    select: () => {
      const saring: [string, unknown][] = [];
      const cari = () => tabel[t].filter((b) => saring.every(([k, v]) => b[k] === v));
      const q = {
        eq: (k: string, v: unknown) => (saring.push([k, v]), q),
        order: () => q,
        limit: () => q,
        maybeSingle: async () => ({ data: cari().at(-1) ?? null, error: null }),
        then: (ok: (v: unknown) => unknown) => ok({ data: cari(), error: null }),
      };
      return q;
    },
    insert: async (b: Baris) => {
      const error = galat("insert", t);
      if (!error) tabel[t].push(t === "lisensi" ? { id: tabel[t].length + 1, status: "aktif", catatan: null, ...b } : b);
      return { error };
    },
    update: (ubah: Baris) => ({
      eq: async (k: string, v: unknown) => {
        const error = galat("update", t);
        if (!error) tabel[t].filter((b) => b[k] === v).forEach((b) => Object.assign(b, ubah));
        return { error };
      },
    }),
  });
  return { tabel, putus, sv: { from, auth: { admin: { inviteUserByEmail: async () => ({ error: null }) } } } };
}

const palsu = vi.hoisted(() => ({ sv: null as unknown }));
vi.mock("@/lib/server-admin", async (asli) => ({ ...(await asli<object>()), klienServis: () => palsu.sv }));

let POST: (r: Request) => Promise<Response>;
let db: ReturnType<typeof buatDb>;
let nomor = 0;
const kirim = async (event: string, id: string, data: object, menit: number, unique_id = `ev-${++nomor}`) => {
  const teks = JSON.stringify({ event, unique_id, timestamp: new Date(Date.now() + menit * 60_000).toISOString(), data: { id, order_id: `ORD-${id}`, ...data } });
  const r = await POST(new Request("https://app.contoh.id/api/pembayaran", { method: "POST", body: teks, headers: { "x-scalev-hmac-sha256": createHmac("sha256", RAHASIA).update(teks).digest("base64") } }));
  return { status: r.status, hasil: ((await r.json()) as { hasil?: string }).hasil };
};
const customer = { name: "Rina", email: "rina@contoh.id", phone: "0812345678" };
const pesan = (id: string, varian = "var-app") => kirim("order.created", id, { payment_status: "unpaid", customer, orderlines: [{ variant_unique_id: varian }] }, 0);
const bayar = (id: string, menit = 1, payment_status = "paid") => kirim("payment.received", id, { payment_status, customer }, menit);
const batal = (id: string, menit = 60, kode?: string) => kirim("order.status_changed", id, { status: "canceled" }, menit, kode);
const lis = () => db.tabel.lisensi[0];

beforeEach(async () => {
  vi.stubEnv("SCALEV_SIGNING_SECRET", RAHASIA);
  vi.stubEnv("SCALEV_VARIANT_IDS", "var-app");
  vi.spyOn(console, "error").mockImplementation(() => {});
  db = buatDb();
  palsu.sv = db.sv;
  ({ POST } = await import("@/app/api/pembayaran/route"));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("refund mencabut akses", () => {
  it.each([
    ["dibatalkan", "order.status_changed", { status: "canceled" }],
    ["diretur", "order.status_changed", { status: "rts" }],
    ["dikembalikan ke belum bayar", "order.payment_status_changed", { payment_status: "unpaid" }],
  ])("pesanan %s", async (_, event, data) => {
    await pesan("a");
    await bayar("a");
    expect(lis().status).toBe("aktif");
    expect((await kirim(event, "a", data, 60)).hasil).toMatch(/^akses dicabut/);
    expect(lis().status).toBe("dicabut");
    expect(lis().catatan).toContain("ORD-a");
    expect(JSON.stringify(db.tabel.pembelian_log.at(-1)?.isi)).not.toContain("rina");
  });

  it("perubahan status biasa dan conflict tidak mencabut, dan tidak memenuhi catatan", async () => {
    await pesan("a");
    await bayar("a");
    const n = db.tabel.pembelian_log.length;
    for (const status of ["confirmed", "in_process", "completed", "closed"]) await kirim("order.status_changed", "a", { status }, 5);
    for (const payment_status of ["paid", "settled", "conflict"]) await kirim("order.payment_status_changed", "a", { payment_status }, 5);
    expect(lis().status).toBe("aktif");
    expect(db.tabel.pembelian_log).toHaveLength(n);
  });

  it("refund pesanan lain (produk lain) tidak menyentuh akses app", async () => {
    await pesan("a");
    await bayar("a");
    await pesan("ebook", "var-ebook");
    await bayar("ebook");
    expect((await batal("ebook")).hasil).toBe("refund: tidak ada akses dari pesanan ini");
    expect(lis().status).toBe("aktif");
  });

  it("database terganggu: 503, kiriman ulang mencabut; kiriman ganda diabaikan", async () => {
    await pesan("a");
    await bayar("a");
    db.putus.aktif = "update:lisensi";
    expect((await batal("a", 60, "ev-batal")).status).toBe(503);
    expect(lis().status).toBe("aktif");
    db.putus.aktif = "";
    await batal("a", 60, "ev-batal");
    expect(lis().status).toBe("dicabut");
    expect((await batal("a", 60, "ev-batal")).hasil).toBe("duplikat");
  });

  it("notifikasi lunas yang terlambat tidak membuka lagi akses yang sudah direfund", async () => {
    await pesan("a");
    await batal("a", 60);
    expect((await bayar("a", 1)).hasil).toBe("pesanan sudah direfund");
    expect(db.tabel.lisensi).toHaveLength(0);
    await pesan("b");
    await bayar("b", 1);
    await batal("b", 60);
    await bayar("b", 90, "settled");
    expect(lis().status).toBe("dicabut");
  });

  it("pesanan sempat batal karena belum bayar, lalu dibayar: tetap dapat akses", async () => {
    await pesan("a");
    await batal("a", 10);
    await bayar("a", 20);
    expect(lis().status).toBe("aktif");
    expect((await batal("a", 11)).hasil).toBe("diabaikan: pembatalan terjadi sebelum dibayar"); // datang terlambat
    expect(lis().status).toBe("aktif");
  });

  it("beli lagi setelah refund: akses aktif lagi; dicabut admin: tetap dicabut", async () => {
    await pesan("a");
    await bayar("a");
    await batal("a");
    await pesan("b");
    await bayar("b", 90);
    expect(lis()).toMatchObject({ status: "aktif", order_id: "ORD-b", catatan: null });
    lis().status = "dicabut";
    await pesan("c");
    expect((await bayar("c", 120)).hasil).toBe("tetap dicabut (cek manual)");
    expect(lis().status).toBe("dicabut");
  });

  it("bayar dua kali, satu direfund: akses tetap sampai keduanya direfund", async () => {
    await pesan("a");
    await bayar("a");
    await pesan("b");
    await bayar("b", 2);
    await batal("a", 60);
    expect(lis()).toMatchObject({ status: "aktif", order_id: "ORD-b" });
    await bayar("a", 65, "settled"); // dana cair dilaporkan setelah refund: bukan pesanan pengganti
    await batal("b", 70);
    expect(lis().status).toBe("dicabut");
  });
});

it("tandaRefund dan catatan", () => {
  expect(tandaRefund({ event: "order.created", statusBayar: "unpaid", statusPesanan: "canceled" })).toBeNull();
  const c = tambahCatatanRefund("transfer BCA", "pesanan dibatalkan", "ORD1");
  expect(c).toBe("[Refund] pesanan dibatalkan, order ORD1\ntransfer BCA");
  expect(tanpaCatatanRefund(c)).toBe("transfer BCA");
  expect(tanpaCatatanRefund("[Refund] x")).toBeNull();
  expect(tambahCatatanRefund("x".repeat(500), "a", "b").length).toBe(500);
});

describe("event uji Scalev", () => {
  const uji = JSON.stringify({ event: "business.test_event", unique_id: "ev-uji", timestamp: "2026-12-23T08:00:00Z", data: {} });
  const minta = (teks: string, kunci: string) => POST(new Request("https://app.contoh.id/api/pembayaran", { method: "POST", body: teks, headers: { "x-scalev-hmac-sha256": createHmac("sha256", kunci).update(teks).digest("base64") } }));
  it("tanda tangan cocok: tercatat, juga bila kunci di env berakhiran baris baru", async () => {
    vi.stubEnv("SCALEV_SIGNING_SECRET", RAHASIA + "\n");
    expect((await minta(uji, RAHASIA)).status).toBe(200);
    expect(db.tabel.pembelian_log).toMatchObject([{ event: "business.test_event", hasil: "tes: tanda tangan cocok" }]);
  });
  it("kunci salah: event uji tetap 200 tetapi terlihat di log; event asli 401", async () => {
    expect((await minta(uji, "salah")).status).toBe(200);
    expect(db.tabel.pembelian_log).toHaveLength(0);
    expect(vi.mocked(console.error).mock.calls.flat().join()).toContain("periksa SCALEV_SIGNING_SECRET");
    expect((await minta(JSON.stringify({ event: "order.created", data: {} }), "salah")).status).toBe(401);
  });
});
