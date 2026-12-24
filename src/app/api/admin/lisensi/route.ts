// Halaman Admin → kelola pembeli: daftar, tambah, cabut/aktifkan, reset perangkat, buat link aktivasi.
import { asalApp, buatLinkAkses, cekAdmin, klienServis } from "@/lib/server-admin";
import { normalEmail, normalWa } from "@/lib/lisensi";
import { tanpaCatatanRefund } from "@/lib/scalev";

export const dynamic = "force-dynamic";

const galat = (pesan: string, status = 400) => Response.json({ error: pesan }, { status });
const BELUM_KUNCI = "Kunci SUPABASE_SERVICE_ROLE_KEY belum dipasang di Vercel. Lihat panduan di PR.";

export async function GET(req: Request) {
  if (!(await cekAdmin(req))) return galat("Khusus admin.", 403);
  const sv = klienServis();
  if (!sv) return galat(BELUM_KUNCI, 503);
  const cari = (new URL(req.url).searchParams.get("cari") ?? "").trim().toLowerCase().slice(0, 80);
  let q = sv.from("lisensi").select("id,email,user_id,status,paket,sumber,order_id,nama,whatsapp,catatan,dibuat").order("dibuat", { ascending: false }).limit(200);
  if (cari) {
    const aman = cari.replace(/[%_,()]/g, " ");
    q = q.or(`email.ilike.%${aman}%,nama.ilike.%${aman}%,whatsapp.ilike.%${aman}%,order_id.ilike.%${aman}%`);
  }
  const { data, error } = await q;
  if (error) return galat(error.message, 500);
  const ids = (data ?? []).map((r) => r.user_id).filter(Boolean) as string[];
  const jumlah: Record<string, number> = {};
  if (ids.length) {
    const batas = new Date(Date.now() - 30 * 864e5).toISOString();
    const { data: pr } = await sv.from("perangkat").select("user_id").in("user_id", ids).gt("terakhir_aktif", batas);
    (pr ?? []).forEach((p) => (jumlah[p.user_id] = (jumlah[p.user_id] ?? 0) + 1));
  }
  const { count } = await sv.from("lisensi").select("id", { count: "exact", head: true }).eq("status", "aktif");
  return Response.json({
    total: count ?? 0,
    data: (data ?? []).map((r) => ({ ...r, perangkat: r.user_id ? (jumlah[r.user_id] ?? 0) : 0, sudahMasuk: !!r.user_id })),
  });
}

export async function POST(req: Request) {
  if (!(await cekAdmin(req))) return galat("Khusus admin.", 403);
  const sv = klienServis();
  if (!sv) return galat(BELUM_KUNCI, 503);
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return galat("Permintaan tidak valid.");
  }
  const email = normalEmail(b.email);
  if (!email) return galat("Email tidak valid.");
  const aksi = String(b.aksi ?? "");

  if (aksi === "simpan") {
    const wa = b.whatsapp ? normalWa(b.whatsapp) : null;
    if (b.whatsapp && !wa) return galat("Nomor WA tidak valid. Contoh: 08123456789");
    // Email yang sudah ada: kolom yang dikosongkan admin tidak menghapus data pembeli yang tersimpan
    const { data: ada, error: galatBaca } = await sv.from("lisensi").select("nama,whatsapp,catatan").eq("email", email).maybeSingle();
    if (galatBaca) return galat(galatBaca.message, 500);
    const { error } = await sv.from("lisensi").upsert(
      {
        email,
        nama: String(b.nama ?? "").trim().slice(0, 120) || ada?.nama || null,
        whatsapp: wa || ada?.whatsapp || null,
        catatan: String(b.catatan ?? "").trim().slice(0, 500) || tanpaCatatanRefund(ada?.catatan ?? null),
        status: "aktif",
        diubah: new Date().toISOString(),
      },
      { onConflict: "email" },
    );
    if (error) return galat(error.message, 500);
    return Response.json({ ok: true });
  }
  if (aksi === "cabut" || aksi === "aktifkan") {
    const ubah: Record<string, unknown> = { status: aksi === "cabut" ? "dicabut" : "aktif", diubah: new Date().toISOString() };
    if (aksi === "aktifkan") {
      // Tanda refund dihapus, supaya bila nanti dicabut admin tidak dianggap refund lagi
      const { data: l, error: galatBaca } = await sv.from("lisensi").select("catatan").eq("email", email).maybeSingle();
      if (galatBaca) return galat(galatBaca.message, 500);
      ubah.catatan = tanpaCatatanRefund(l?.catatan ?? null);
    }
    const { error } = await sv.from("lisensi").update(ubah).eq("email", email);
    if (error) return galat(error.message, 500);
    return Response.json({ ok: true });
  }
  if (aksi === "reset_perangkat") {
    const { data: l } = await sv.from("lisensi").select("user_id").eq("email", email).maybeSingle();
    if (l?.user_id) {
      const { error } = await sv.from("perangkat").delete().eq("user_id", l.user_id);
      if (error) return galat(error.message, 500);
    }
    return Response.json({ ok: true });
  }
  if (aksi === "link") {
    const { data: l } = await sv.from("lisensi").select("status").eq("email", email).maybeSingle();
    if (!l || l.status !== "aktif") return galat("Email ini belum punya lisensi aktif.");
    try {
      const link = await buatLinkAkses(sv, email, asalApp(req));
      return Response.json({ link });
    } catch (e) {
      return galat(e instanceof Error ? e.message : "Link gagal dibuat", 500);
    }
  }
  return galat("Aksi tidak dikenal.");
}
