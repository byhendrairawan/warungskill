// Webhook pembayaran.
// 1) Scalev (utama): Settings > Developers > Webhooks → URL https://<domain-app>/api/pembayaran
//    Event: order.created + payment.received. Tanda tangan dicek dengan SCALEV_SIGNING_SECRET.
//    Lisensi hanya dibuat untuk produk app (SCALEV_VARIANT_IDS), karena toko Scalev juga menjual produk lain.
// 2) Platform lain (cadangan): ?token=<WEBHOOK_PEMBAYARAN_TOKEN>, format umum.
// Semua kiriman dicatat di tabel pembelian_log.
import type { SupabaseClient } from "@supabase/supabase-js";
import { bacaPembelian } from "@/lib/lisensi";
import { type EventScalev, bacaEventScalev, sudahDibayar, tandaTanganScalevSah, varianApp } from "@/lib/scalev";
import { asalApp, klienServis, samaAman } from "@/lib/server-admin";

export const dynamic = "force-dynamic";
const MAKS_BYTE = 256_000;
const ok = (hasil: string) => Response.json({ ok: true, hasil });
/** Gangguan sementara (database): jawab 503 supaya platform pembayaran mengirim ulang. JANGAN catat event_id-nya. */
const ulangi = (tahap: string, e: unknown, order: string | null) => {
  console.error(JSON.stringify({ tipe: "galat-server", tahap, pesan: String((e as { message?: unknown } | null)?.message ?? e).slice(0, 300), order }));
  return Response.json({ error: "Gangguan sementara, kirim ulang" }, { status: 503 });
};

/** Buat lisensi aktif (aman diulang; melempar galat bila database sedang terganggu) + coba kirim email undangan (terkirim bila SMTP sudah dipasang di Supabase). */
async function beriLisensi(sv: SupabaseClient, req: Request, d: { email: string; nama: string | null; wa: string | null; order: string | null }) {
  const { data: lama, error: galatLama } = await sv.from("lisensi").select("id,status").eq("email", d.email).maybeSingle();
  if (galatLama) throw galatLama;
  if (lama) return lama.status === "aktif" ? "sudah ada" : "tetap dicabut (cek manual)";
  const { error } = await sv.from("lisensi").insert({ email: d.email, nama: d.nama, whatsapp: d.wa, order_id: d.order, sumber: "webhook" });
  if (error) {
    if (error.code === "23505") return "sudah ada (order sama)";
    if (/^2[23]/.test(error.code ?? "")) return "gagal: " + error.message.slice(0, 200); // datanya ditolak: diulang pun percuma, admin cek manual
    throw error;
  }
  const undang = await sv.auth.admin.inviteUserByEmail(d.email, { redirectTo: `${asalApp(req)}/masuk/sandi` }).catch((e) => ({ error: e }));
  return undang.error ? "lisensi dibuat (email belum terkirim, kirim link via WA)" : "lisensi dibuat + email terkirim";
}

async function catat(sv: SupabaseClient, baris: Record<string, unknown>) {
  const { error } = await sv.from("pembelian_log").insert(baris);
  if (error && error.code !== "23505") throw error; // 23505 = event yang sama sudah tercatat
}

async function prosesScalev(sv: SupabaseClient, req: Request, e: EventScalev, body: unknown): Promise<Response> {
  // Kiriman ganda (Scalev mengirim minimal sekali): abaikan bila event ini sudah pernah dicatat
  if (e.eventId) {
    const { data: ada, error } = await sv.from("pembelian_log").select("id").eq("event_id", e.eventId).maybeSingle();
    if (error) throw error;
    if (ada) return ok("duplikat");
  }
  const dasar = { sumber: "scalev", event: e.event, event_id: e.eventId, pesanan_id: e.pesananId, order_id: e.nomorOrder, email: e.email, isi: body as object };

  if (e.event === "order.created") {
    await catat(sv, { ...dasar, hasil: "pesanan dicatat" });
    return ok("pesanan dicatat");
  }

  if (e.event === "payment.received" && sudahDibayar(e.statusBayar)) {
    // payment.received tidak membawa daftar produk: ambil dari catatan order.created
    const { data: pesanan, error } = await sv.from("pembelian_log").select("email,isi").eq("event", "order.created").eq("pesanan_id", e.pesananId ?? "").order("id", { ascending: false }).limit(1).maybeSingle();
    if (error) throw error;
    if (!pesanan) {
      const umurJam = e.waktu ? (Date.now() - Date.parse(e.waktu)) / 3.6e6 : 0;
      if (umurJam < 24) return Response.json({ error: "Menunggu data pesanan" }, { status: 503 }); // Scalev akan mengirim ulang
      await catat(sv, { ...dasar, hasil: "gagal: data pesanan tidak ditemukan (cek manual)" });
      return ok("perlu dicek manual");
    }
    const snap = bacaEventScalev(pesanan.isi);
    const app = varianApp();
    if (!snap.varian.some((v) => app.has(v))) {
      await catat(sv, { ...dasar, hasil: app.size ? "bukan produk app" : "gagal: SCALEV_VARIANT_IDS belum diisi (cek manual)" });
      return ok("bukan produk app");
    }
    const email = snap.email ?? e.email;
    if (!email) {
      await catat(sv, { ...dasar, hasil: "gagal: email pembeli kosong (cek manual)" });
      return ok("perlu dicek manual");
    }
    const hasil = await beriLisensi(sv, req, { email, nama: snap.nama ?? e.nama, wa: snap.wa ?? e.wa, order: snap.nomorOrder ?? e.nomorOrder });
    await catat(sv, { ...dasar, email, hasil });
    if (hasil.startsWith("gagal")) console.error(JSON.stringify({ tipe: "galat-server", tahap: "webhook-scalev", hasil, order: e.nomorOrder }));
    return ok(hasil);
  }

  await catat(sv, { ...dasar, hasil: "diabaikan" });
  return ok("diabaikan");
}

export async function POST(req: Request) {
  const teks = await req.text();
  if (teks.length > MAKS_BYTE) return Response.json({ error: "Terlalu besar" }, { status: 413 });
  const sv = klienServis();
  const tandaScalev = req.headers.get("x-scalev-hmac-sha256");

  // ---------- Scalev ----------
  if (tandaScalev !== null) {
    // Event uji saat webhook diaktifkan di Scalev: selalu dijawab 200 (tidak mengubah apa pun),
    // supaya webhook bisa diaktifkan sebelum kunci tanda tangan dipasang di Vercel.
    if (/^\s*\{[^]*"event"\s*:\s*"business\.test_event"/.test(teks.slice(0, 300))) return ok("tes diterima");
    if (!tandaTanganScalevSah(teks, tandaScalev, process.env.SCALEV_SIGNING_SECRET)) return Response.json({ error: "Tanda tangan salah" }, { status: 401 });
    let body: unknown;
    try {
      body = JSON.parse(teks);
    } catch {
      return Response.json({ error: "JSON tidak valid" }, { status: 400 });
    }
    const e = bacaEventScalev(body);
    if (e.event === "business.test_event") return ok("tes diterima");
    if (!sv) return Response.json({ error: "Server belum siap" }, { status: 503 });

    try {
      return await prosesScalev(sv, req, e, body);
    } catch (g) {
      return ulangi("webhook-scalev", g, e.nomorOrder);
    }
  }

  // ---------- Platform lain (token) ----------
  const rahasia = process.env.WEBHOOK_PEMBAYARAN_TOKEN;
  const token = new URL(req.url).searchParams.get("token") ?? req.headers.get("x-webhook-token") ?? "";
  if (!rahasia || rahasia.length < 16 || !samaAman(token, rahasia)) return Response.json({ error: "Tidak diizinkan" }, { status: 401 });
  if (!sv) return Response.json({ error: "Server belum siap" }, { status: 503 });
  let body: unknown;
  try {
    body = JSON.parse(teks);
  } catch {
    body = Object.fromEntries(new URLSearchParams(teks)); // sebagian platform mengirim form-urlencoded
  }
  const d = bacaPembelian(body);
  let hasil = "diabaikan: belum lunas";
  try {
    if (d.lunas && !d.email) hasil = "gagal: email tidak ditemukan";
    else if (d.lunas && d.email) hasil = await beriLisensi(sv, req, { email: d.email, nama: d.nama, wa: d.wa, order: d.orderId });
    await catat(sv, { sumber: (req.headers.get("user-agent") ?? "").slice(0, 80), order_id: d.orderId, email: d.email, hasil, isi: typeof body === "object" ? body : { teks: teks.slice(0, 2000) } });
  } catch (g) {
    return ulangi("webhook-pembayaran", g, d.orderId);
  }
  if (hasil.startsWith("gagal")) console.error(JSON.stringify({ tipe: "galat-server", tahap: "webhook-pembayaran", hasil, order: d.orderId }));
  return ok(hasil);
}
