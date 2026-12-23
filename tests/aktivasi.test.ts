// Alur bayar sampai akses dengan Supabase tiruan di memori: landing page → webhook Scalev → tombol buat kata sandi.
import { createHash, createHmac, randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MASA_KODE_MS } from "@/lib/aktivasi";
import { MASA_BUKTI_MS, bacaBuktiTersimpan } from "@/lib/bukti-beli";

type Baris = Record<string, unknown>;
const db = vi.hoisted(() => ({ tabel: {} as Record<string, Record<string, unknown>[]>, akun: new Map<string, { last_sign_in_at: string | null }>(), undangGagal: false }));

vi.mock("@supabase/supabase-js", () => {
  const ambil = (b: Baris, jalur: string) => jalur.split(/->>?/).reduce<unknown>((o, k) => (o as Baris | undefined)?.[k], b);
  const dari = (t: string) => {
    const isi = (db.tabel[t] ??= []);
    let baris = [...isi];
    const q = {
      select: () => q,
      eq: (k: string, v: unknown) => ((baris = baris.filter((b) => ambil(b, k) === v)), q),
      order: (k: string, o: { ascending: boolean }) => (baris.sort((a, b) => (Number(a[k]) - Number(b[k])) * (o.ascending ? 1 : -1)), q),
      limit: (n: number) => ((baris = baris.slice(0, n)), q),
      maybeSingle: async () => ({ data: baris[0] ?? null, error: null }),
      insert: async (b: Baris) => {
        const kunci = t === "lisensi" ? "email" : "event_id";
        if (b[kunci] && isi.some((x) => x[kunci] === b[kunci])) return { error: { code: "23505", message: "ganda" } };
        isi.push({ id: isi.length + 1, dibuat: new Date().toISOString(), ...(t === "lisensi" ? { status: "aktif", user_id: null } : {}), ...b });
        return { error: null };
      },
    };
    return q;
  };
  const admin = {
    inviteUserByEmail: async (email: string) => {
      if (db.undangGagal) return { error: { message: "email belum dipasang" } };
      db.akun.set(email, { last_sign_in_at: null });
      return { error: null };
    },
    generateLink: async ({ type, email }: { type: string; email: string }) => {
      const ada = db.akun.get(email);
      if (type === "invite" && ada) return { data: {}, error: { message: "sudah terdaftar" } };
      if (!ada) db.akun.set(email, { last_sign_in_at: null });
      return { data: { user: db.akun.get(email), properties: { action_link: `https://auth.contoh/${type}?e=${email}` } }, error: null };
    },
  };
  return { createClient: () => ({ from: dari, auth: { admin } }) };
});

process.env.SUPABASE_SERVICE_ROLE_KEY = "kunci-uji";
process.env.SCALEV_SIGNING_SECRET = "rahasia-uji";
process.env.SCALEV_VARIANT_IDS = "variant_APP";

const { POST: webhook } = await import("@/app/api/pembayaran/route");
const { POST: daftar } = await import("@/app/api/aktivasi/daftar/route");
const { POST: tukar } = await import("@/app/api/aktivasi/route");

let ip = 0;
const minta = (jalur: string, isi: string, h: Record<string, string> = {}) =>
  new Request(`https://app.contoh${jalur}`, { method: "POST", body: isi, headers: { "x-forwarded-for": `10.0.0.${++ip}`, ...h } });
const kirimWebhook = (b: object) => {
  const s = JSON.stringify(b);
  return webhook(minta("/api/pembayaran", s, { "x-scalev-hmac-sha256": createHmac("sha256", "rahasia-uji").update(s).digest("base64") }));
};
const sidik = (k: string) => createHash("sha256").update(k).digest("hex");
const cek = async (kode: string) => (await tukar(minta("/api/aktivasi", JSON.stringify({ kode })))).json();
const pesan = (n: string, varian = "variant_APP", email = "Rina@Gmail.com") => ({
  event: "order.created", unique_id: `ev_${n}`, timestamp: new Date().toISOString(),
  data: { id: `id_${n}`, order_id: `NO${n}`, secret_slug: `slug_rahasia_pesanan_${n}`, payment_status: "unpaid", customer: { name: "Rina", email, phone: "08123456789" }, orderlines: [{ variant_unique_id: varian }] },
});
const lunas = (n: string, status = "paid") => ({ event: "payment.received", unique_id: `by_${n}_${status}`, timestamp: new Date().toISOString(), data: { id: `id_${n}`, order_id: `NO${n}`, payment_status: status, customer: {} } });
const titip = (n: string, kode: string) => daftar(minta("/api/aktivasi/daftar", JSON.stringify({ pesanan: `slug_rahasia_pesanan_${n}`, sidik: sidik(kode) })));

let kode = "";
beforeEach(() => {
  db.tabel = {};
  db.akun.clear();
  db.undangGagal = false;
  kode = randomBytes(32).toString("base64url");
});

describe("bayar sampai akses", () => {
  it.each([false, true])("lunas → tombol buat kata sandi (email undangan gagal: %s)", async (gagal) => {
    db.undangGagal = gagal;
    expect((await titip("1", kode)).status).toBe(200);
    expect(await cek(kode)).toEqual({ status: "menunggu" });
    await kirimWebhook(pesan("1"));
    expect(await cek(kode)).toEqual({ status: "menunggu" });
    await kirimWebhook(lunas("1"));
    const d = await cek(kode);
    expect(d.status).toBe("siap");
    expect(d.link).toContain("rina@gmail.com");
    await kirimWebhook(lunas("1", "settled")); // lunas lalu settled tetap satu lisensi
    expect(db.tabel.lisensi).toHaveLength(1);
  });

  it("akun yang sudah dipakai tidak bisa diambil alih dengan kode", async () => {
    await titip("1", kode);
    await kirimWebhook(pesan("1"));
    await kirimWebhook(lunas("1"));
    db.akun.set("rina@gmail.com", { last_sign_in_at: "2026-12-23T00:00:00Z" });
    expect(await cek(kode)).toEqual({ status: "sudah" });
  });

  it("email yang sudah punya lisensi dari pesanan lain diarahkan masuk", async () => {
    await kirimWebhook(pesan("1"));
    await kirimWebhook(lunas("1"));
    await titip("2", kode);
    await kirimWebhook(pesan("2"));
    await kirimWebhook(lunas("2"));
    expect(await cek(kode)).toEqual({ status: "sudah" });
  });

  it("produk lain di toko yang sama tidak memberi akses", async () => {
    await titip("3", kode);
    await kirimWebhook(pesan("3", "variant_LAIN"));
    await kirimWebhook(lunas("3"));
    expect((await cek(kode)).status).toBe("tidak_dikenal");
    expect(db.tabel.lisensi ?? []).toHaveLength(0);
  });

  it("hanya kode pertama per pesanan yang berlaku; kode tebakan dan kedaluwarsa ditolak", async () => {
    const lain = randomBytes(32).toString("base64url");
    await titip("1", kode);
    await titip("1", lain);
    await kirimWebhook(pesan("1"));
    await kirimWebhook(lunas("1"));
    expect((await cek(lain)).status).toBe("tidak_dikenal");
    expect((await cek(randomBytes(32).toString("base64url"))).status).toBe("tidak_dikenal");
    expect((await cek("pendek")).status).toBe("tidak_dikenal");
    db.tabel.pembelian_log.find((b) => b.event === "aktivasi.daftar")!.dibuat = "2026-01-01T00:00:00Z";
    expect((await cek(kode)).status).toBe("tidak_dikenal");
  });

  const lewatLink = async (pesanan: string) => (await tukar(minta("/api/aktivasi", JSON.stringify({ pesanan })))).json();

  it("halaman pembayaran hilang: link pesanan memberi tombol buat kata sandi setelah lunas", async () => {
    const link = "https://kukinara.myscalev.com/o/slug_rahasia_pesanan_1";
    await kirimWebhook(pesan("1"));
    expect(await lewatLink(link)).toEqual({ status: "menunggu" });
    await kirimWebhook(lunas("1"));
    expect((await lewatLink(`Cek pesanan: ${link}/success ya kak`)).link).toContain("rina@gmail.com");
    expect((await lewatLink("slug_rahasia_pesanan_1")).status).toBe("siap");
  });

  it("link pesanan tidak bisa mengambil alih: akun terpakai, produk lain, tebakan, email, nomor order, kedaluwarsa", async () => {
    await kirimWebhook(pesan("1"));
    await kirimWebhook(lunas("1"));
    await kirimWebhook(pesan("3", "variant_LAIN", "lain@gmail.com"));
    await kirimWebhook(lunas("3"));
    for (const x of ["slug_rahasia_pesanan_3", "slug_rahasia_pesanan_9", "rina@gmail.com", "NO1", ""]) expect(await lewatLink(x)).toEqual({ status: "tidak_dikenal" });
    db.akun.set("rina@gmail.com", { last_sign_in_at: "2026-12-23T00:00:00Z" });
    expect(await lewatLink("slug_rahasia_pesanan_1")).toEqual({ status: "sudah" });
    db.akun.set("rina@gmail.com", { last_sign_in_at: null });
    db.tabel.pembelian_log.find((b) => b.event === "order.created")!.dibuat = "2026-01-01T00:00:00Z";
    expect(await lewatLink("slug_rahasia_pesanan_1")).toEqual({ status: "tidak_dikenal" });
  });

  it("kode yang tersimpan di browser berlaku 7 hari", () => {
    const t = Date.now();
    expect(bacaBuktiTersimpan(JSON.stringify({ k: "abc", t }), t + MASA_BUKTI_MS - 1)).toBe("abc");
    expect(bacaBuktiTersimpan(JSON.stringify({ k: "abc", t }), t + MASA_BUKTI_MS)).toBeNull();
    expect(MASA_BUKTI_MS).toBe(MASA_KODE_MS);
    for (const x of [null, "rusak", "{}", "3"]) expect(bacaBuktiTersimpan(x)).toBeNull();
  });

  it("pendaftaran menolak data rusak", async () => {
    expect((await daftar(minta("/api/aktivasi/daftar", "bukan json"))).status).toBe(400);
    expect((await daftar(minta("/api/aktivasi/daftar", JSON.stringify({ pesanan: "x", sidik: "y" })))).status).toBe(400);
  });
});
