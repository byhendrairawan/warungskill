// Halaman "pembayaran diterima" menukar kode aktivasi dengan link buat kata sandi.
// Semua syarat dicek dari data webhook yang bertanda tangan, bukan dari browser.
import type { SupabaseClient } from "@supabase/supabase-js";
import { EVENT_DAFTAR, bacaKode, idEventSidik, kodeMasihBerlaku, sidikKode, type StatusAktivasi } from "@/lib/aktivasi";
import { buatPembatas } from "@/lib/batas-laju";
import { bacaEventScalev } from "@/lib/scalev";
import { asalApp, buatLinkAktivasiBaru, klienServis } from "@/lib/server-admin";

export const dynamic = "force-dynamic";
const perIp = buatPembatas(120, 15 * 60_000); // halaman mengecek berulang selama menunggu webhook
const jawab = (badan: { status: StatusAktivasi; link?: string } | { error: string }, status = 200) =>
  Response.json(badan, { status, headers: { "Cache-Control": "no-store" } });

/** Gangguan database harus terlihat sebagai galat (halaman mencoba lagi), bukan sebagai "kode tidak dikenal" */
function isi<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

async function tukar(sv: SupabaseClient, kode: string, asal: string): Promise<{ status: StatusAktivasi; link?: string }> {
  const daftar = isi(await sv.from("pembelian_log").select("id,pesanan_id,dibuat").eq("event_id", idEventSidik(sidikKode(kode))).eq("event", EVENT_DAFTAR).maybeSingle());
  if (!daftar?.pesanan_id || !kodeMasihBerlaku(daftar.dibuat)) return { status: "tidak_dikenal" };

  // Satu pesanan hanya melayani kode pertama yang didaftarkan
  const pertama = isi(await sv.from("pembelian_log").select("id").eq("event", EVENT_DAFTAR).eq("pesanan_id", daftar.pesanan_id).order("id", { ascending: true }).limit(1).maybeSingle());
  if (pertama?.id !== daftar.id) return { status: "tidak_dikenal" };

  const pesanan = isi(await sv.from("pembelian_log").select("pesanan_id,isi").eq("event", "order.created").eq("isi->data->>secret_slug", daftar.pesanan_id).order("id", { ascending: false }).limit(1).maybeSingle());
  if (!pesanan?.pesanan_id) return { status: "menunggu" };
  const bayar = isi(await sv.from("pembelian_log").select("id").eq("event", "payment.received").eq("pesanan_id", pesanan.pesanan_id).limit(1).maybeSingle());
  if (!bayar) return { status: "menunggu" };

  const p = bacaEventScalev(pesanan.isi);
  if (!p.email || !p.nomorOrder) return { status: "tidak_dikenal" };
  const lis = isi(await sv.from("lisensi").select("status,order_id,user_id").eq("email", p.email).maybeSingle());
  if (!lis || lis.status !== "aktif") return { status: "tidak_dikenal" };
  // Email ini sudah punya akses dari pembelian lain, atau akunnya sudah dipakai: cukup masuk seperti biasa
  if (lis.order_id !== p.nomorOrder || lis.user_id) return { status: "sudah" };
  const link = await buatLinkAktivasiBaru(sv, p.email, asal);
  return link ? { status: "siap", link } : { status: "sudah" };
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  if (!perIp(ip)) return jawab({ error: "Terlalu banyak percobaan. Coba lagi 15 menit lagi." }, 429);
  let kode: string | null = null;
  try {
    kode = bacaKode((await req.json())?.kode);
  } catch {}
  if (!kode) return jawab({ status: "tidak_dikenal" });
  const sv = klienServis();
  if (!sv) return jawab({ error: "Server belum siap" }, 503);
  try {
    return jawab(await tukar(sv, kode, asalApp(req)));
  } catch (e) {
    console.error(JSON.stringify({ tipe: "galat-server", tahap: "aktivasi", pesan: String((e as { message?: unknown } | null)?.message ?? e).slice(0, 300) }));
    return jawab({ error: "Gagal menyiapkan akses" }, 500);
  }
}
