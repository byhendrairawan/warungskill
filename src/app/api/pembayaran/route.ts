// Webhook pembayaran dari platform checkout (Scalev, Lynk.id, Mayar, Midtrans, dll.).
// Pasang URL ini di platform:  https://<domain-app>/api/pembayaran?token=<WEBHOOK_PEMBAYARAN_TOKEN>
// Pembayaran lunas → lisensi aktif untuk email pembeli. Semua kiriman dicatat di tabel pembelian_log.
import { bacaPembelian } from "@/lib/lisensi";
import { klienServis, samaAman } from "@/lib/server-admin";

export const dynamic = "force-dynamic";
const MAKS_BYTE = 64_000;

export async function POST(req: Request) {
  const rahasia = process.env.WEBHOOK_PEMBAYARAN_TOKEN;
  const token = new URL(req.url).searchParams.get("token") ?? req.headers.get("x-webhook-token") ?? "";
  if (!rahasia || rahasia.length < 16 || !samaAman(token, rahasia)) return Response.json({ error: "Tidak diizinkan" }, { status: 401 });
  const sv = klienServis();
  if (!sv) return Response.json({ error: "Server belum siap" }, { status: 503 });

  const teks = await req.text();
  if (teks.length > MAKS_BYTE) return Response.json({ error: "Terlalu besar" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(teks);
  } catch {
    body = Object.fromEntries(new URLSearchParams(teks)); // sebagian platform mengirim form-urlencoded
  }
  const d = bacaPembelian(body);
  const sumber = (req.headers.get("user-agent") ?? "").slice(0, 80);

  let hasil = "diabaikan: belum lunas";
  if (d.lunas && !d.email) hasil = "gagal: email tidak ditemukan";
  else if (d.lunas && d.email) {
    const { data: lama } = await sv.from("lisensi").select("id,status").eq("email", d.email).maybeSingle();
    if (lama) {
      hasil = lama.status === "aktif" ? "sudah ada" : "tetap dicabut (cek manual)";
    } else {
      const { error } = await sv.from("lisensi").insert({ email: d.email, nama: d.nama, whatsapp: d.wa, order_id: d.orderId, sumber: "webhook" });
      hasil = error ? (error.code === "23505" ? "sudah ada (order sama)" : "gagal: " + error.message.slice(0, 200)) : "lisensi dibuat";
    }
  }
  await sv.from("pembelian_log").insert({ sumber, order_id: d.orderId, email: d.email, hasil, isi: typeof body === "object" ? body : { teks: teks.slice(0, 2000) } });
  if (hasil.startsWith("gagal")) console.error(JSON.stringify({ tipe: "galat-server", tahap: "webhook-pembayaran", hasil, order: d.orderId }));
  return Response.json({ ok: true, hasil });
}
