// Webhook pembayaran.
// 1) Scalev (utama): Settings > Developers > Webhooks → URL https://<domain-app>/api/pembayaran
//    Event: order.created + payment.received (memberi akses), order.status_changed + order.payment_status_changed
//    (mencabut akses saat refund). Tanda tangan dicek dengan SCALEV_SIGNING_SECRET.
//    Lisensi hanya dibuat untuk produk app (SCALEV_VARIANT_IDS), karena toko Scalev juga menjual produk lain.
// 2) Platform lain (cadangan): ?token=<WEBHOOK_PEMBAYARAN_TOKEN>, format umum.
// Semua kiriman dicatat di tabel pembelian_log.
import type { SupabaseClient } from "@supabase/supabase-js";
import { bacaPembelian } from "@/lib/lisensi";
import { CATATAN_REFUND, type EventScalev, bacaEventScalev, sudahDibayar, tambahCatatanRefund, tandaRefund, tandaTanganScalevSah, tanpaCatatanRefund, varianApp } from "@/lib/scalev";
import { asalApp, klienServis, samaAman } from "@/lib/server-admin";

export const dynamic = "force-dynamic";
const MAKS_BYTE = 256_000;
const ok = (hasil: string) => Response.json({ ok: true, hasil });
/** Gangguan sementara (database): jawab 503 supaya platform pembayaran mengirim ulang. JANGAN catat event_id-nya. */
const ulangi = (tahap: string, e: unknown, order: string | null) => {
  console.error(JSON.stringify({ tipe: "galat-server", tahap, pesan: String((e as { message?: unknown } | null)?.message ?? e).slice(0, 300), order }));
  return Response.json({ error: "Gangguan sementara, kirim ulang" }, { status: 503 });
};

const SUDAH_ADA = "sudah ada";

/** Buat lisensi aktif (aman diulang; melempar galat bila database sedang terganggu) + coba kirim email undangan (terkirim bila SMTP sudah dipasang di Supabase). */
async function beriLisensi(sv: SupabaseClient, req: Request, d: { email: string; nama: string | null; wa: string | null; order: string | null }) {
  const { data: lama, error: galatLama } = await sv.from("lisensi").select("id,status,order_id,catatan").eq("email", d.email).maybeSingle();
  if (galatLama) throw galatLama;
  if (lama?.status === "aktif") return SUDAH_ADA;
  if (lama) {
    // Dicabut karena refund lalu membeli lagi dengan pesanan baru: aktifkan. Yang dicabut admin tetap dicabut.
    if (!lama.catatan?.startsWith(CATATAN_REFUND) || !d.order || lama.order_id === d.order) return "tetap dicabut (cek manual)";
    const { error } = await sv.from("lisensi").update({ status: "aktif", order_id: d.order, catatan: tanpaCatatanRefund(lama.catatan), diubah: new Date().toISOString() }).eq("id", lama.id);
    if (error) throw error;
    return "akses diaktifkan lagi (beli lagi setelah refund)";
  }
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

/**
 * Pesanan ini direfund sesudah dibayar? Dibandingkan dengan pembayaran PERTAMA, karena Scalev mengirim
 * payment.received lagi saat dana cair (settled) dan urutan kiriman tidak dijamin.
 */
async function sudahDirefund(sv: SupabaseClient, pesananId: string | null, waktuBayar: string | null, baru?: EventScalev) {
  if (!pesananId) return false;
  const { data, error } = await sv.from("pembelian_log").select("isi").eq("pesanan_id", pesananId);
  if (error) throw error;
  const semua = (data ?? []).map((b) => bacaEventScalev(b.isi));
  const jam = (w: string | null) => Date.parse(w ?? "");
  const dibayar = [waktuBayar, ...semua.filter((e) => e.event === "payment.received").map((e) => e.waktu)].map(jam).filter(Number.isFinite);
  return (baru ? [baru] : semua).some((e) => !!tandaRefund(e) && !(jam(e.waktu) <= Math.min(...dibayar)));
}

/** Cabut lisensi yang berasal dari pesanan yang direfund (aman diulang). */
async function cabutKarenaRefund(sv: SupabaseClient, e: EventScalev, alasan: string): Promise<string> {
  if (!e.nomorOrder) return "gagal: nomor order kosong (cek manual)";
  const { data: lis, error } = await sv.from("lisensi").select("id,status,email,catatan").eq("order_id", e.nomorOrder).maybeSingle();
  if (error) throw error;
  if (!lis) return "refund: tidak ada akses dari pesanan ini";
  if (lis.status !== "aktif") return "refund: akses sudah dicabut";
  if (e.pesananId && !(await sudahDirefund(sv, e.pesananId, null, e))) return "diabaikan: pembatalan terjadi sebelum dibayar";

  // Pembeli yang sama membayar pesanan app lain yang tidak direfund: aksesnya tetap, pindah ke pesanan itu
  const { data: lain, error: galatLain } = await sv.from("pembelian_log").select("pesanan_id,order_id,isi").eq("event", "payment.received").eq("email", lis.email).eq("hasil", SUDAH_ADA);
  if (galatLain) throw galatLain;
  let pengganti: string | null = null;
  for (const b of lain ?? []) {
    if (!b.order_id || b.order_id === e.nomorOrder) continue;
    if (await sudahDirefund(sv, b.pesanan_id, bacaEventScalev(b.isi).waktu)) continue;
    pengganti = b.order_id;
    break;
  }
  const ubah = pengganti ? { order_id: pengganti } : { status: "dicabut", catatan: tambahCatatanRefund(lis.catatan, alasan, e.nomorOrder) };
  const { error: galatUbah } = await sv.from("lisensi").update({ ...ubah, diubah: new Date().toISOString() }).eq("id", lis.id);
  if (galatUbah) throw galatUbah;
  return pengganti ? "refund: akses tetap (ada pesanan lain yang lunas)" : `akses dicabut (${alasan})`;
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
    if (await sudahDirefund(sv, e.pesananId, e.waktu)) {
      await catat(sv, { ...dasar, email, hasil: "tidak diberi akses: pesanan sudah direfund" });
      return ok("pesanan sudah direfund");
    }
    const hasil = await beriLisensi(sv, req, { email, nama: snap.nama ?? e.nama, wa: snap.wa ?? e.wa, order: snap.nomorOrder ?? e.nomorOrder });
    await catat(sv, { ...dasar, email, hasil });
    if (hasil.startsWith("gagal")) console.error(JSON.stringify({ tipe: "galat-server", tahap: "webhook-scalev", hasil, order: e.nomorOrder }));
    return ok(hasil);
  }

  const alasan = tandaRefund(e);
  if (alasan) {
    const hasil = await cabutKarenaRefund(sv, e, alasan);
    // Toko juga menjual produk lain: simpan seperlunya saja, tanpa data pembeli
    const ringkas = { event: e.event, timestamp: e.waktu, data: { id: e.pesananId, order_id: e.nomorOrder, status: e.statusPesanan, payment_status: e.statusBayar } };
    await catat(sv, { ...dasar, isi: ringkas, hasil });
    return ok(hasil);
  }
  // Perubahan status biasa (diproses, selesai, dst.) terlalu sering untuk dicatat
  if (e.event === "order.status_changed" || e.event === "order.payment_status_changed") return ok("diabaikan");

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
    const kunci = process.env.SCALEV_SIGNING_SECRET?.trim(); // spasi/baris baru ikut tersalin saat menempel kunci
    const sah = tandaTanganScalevSah(teks, tandaScalev, kunci);
    // Event uji saat webhook disimpan di Scalev: selalu dijawab 200 (tidak mengubah apa pun), supaya webhook
    // bisa diaktifkan sebelum kunci dipasang. Hasil ceknya dicatat, karena kunci yang salah membuat semua
    // notifikasi pembayaran ditolak tanpa terlihat.
    const uji = /^\s*\{[^]*"event"\s*:\s*"business\.test_event"/.test(teks.slice(0, 300));
    if (!sah) {
      console.error(JSON.stringify({ tipe: "galat-server", tahap: "webhook-scalev", pesan: kunci ? "tanda tangan tidak cocok: periksa SCALEV_SIGNING_SECRET" : "SCALEV_SIGNING_SECRET belum dipasang", uji }));
      return uji ? ok("tes diterima") : Response.json({ error: "Tanda tangan salah" }, { status: 401 });
    }
    let body: unknown;
    try {
      body = JSON.parse(teks);
    } catch {
      return Response.json({ error: "JSON tidak valid" }, { status: 400 });
    }
    const e = bacaEventScalev(body);
    if (!sv) {
      console.error(JSON.stringify({ tipe: "galat-server", tahap: "webhook-scalev", pesan: "SUPABASE_SERVICE_ROLE_KEY belum dipasang", uji }));
      return uji ? ok("tes diterima") : Response.json({ error: "Server belum siap" }, { status: 503 });
    }

    try {
      if (e.event === "business.test_event") {
        await catat(sv, { sumber: "scalev", event: e.event, event_id: e.eventId, hasil: "tes: tanda tangan cocok" });
        return ok("tes diterima");
      }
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
