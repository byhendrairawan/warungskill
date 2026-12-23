// Dipanggil landing page tepat setelah pesanan dibuat: menautkan sidik kode aktivasi ke pesanan.
// Yang tahu secret_slug hanya pembeli dan toko. Pendaftar pertama untuk satu pesanan yang dipakai.
// Tidak memberi akses apa pun; lisensi tetap hanya dibuat oleh webhook pembayaran.
import { EVENT_DAFTAR, bacaSidik, bacaSlugPesanan, idEventSidik } from "@/lib/aktivasi";
import { buatPembatas } from "@/lib/batas-laju";
import { klienServis } from "@/lib/server-admin";

export const dynamic = "force-dynamic";
const perIp = buatPembatas(10, 15 * 60_000);
const CORS = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
const jawab = (isi: object, status = 200) => Response.json(isi, { status, headers: CORS });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  if (!perIp(ip)) return jawab({ error: "Terlalu banyak percobaan" }, 429);
  const mentah = await req.text();
  if (mentah.length > 1000) return jawab({ error: "Terlalu besar" }, 413);
  let b: Record<string, unknown> = {};
  try {
    b = JSON.parse(mentah) ?? {};
  } catch {}
  const slug = bacaSlugPesanan(b.pesanan);
  const sidik = bacaSidik(b.sidik);
  if (!slug || !sidik) return jawab({ error: "Data tidak valid" }, 400);
  const sv = klienServis();
  if (!sv) return jawab({ error: "Server belum siap" }, 503);
  const { error } = await sv.from("pembelian_log").insert({ sumber: "lp", event: EVENT_DAFTAR, event_id: idEventSidik(sidik), pesanan_id: slug, hasil: "kode aktivasi didaftarkan" });
  if (error && error.code !== "23505") return jawab({ error: "Gagal menyimpan" }, 500);
  return jawab({ ok: true });
}
