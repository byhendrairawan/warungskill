// "Lupa kata sandi" / "Aktifkan akses": kirim link buat kata sandi ke email.
// Selalu menjawab sama (tidak membocorkan email mana yang terdaftar).
import { buatPembatas } from "@/lib/batas-laju";
import { normalEmail } from "@/lib/lisensi";
import { asalApp, klienPublik, klienServis } from "@/lib/server-admin";

export const dynamic = "force-dynamic";
const perIp = buatPembatas(5, 15 * 60_000);
const perEmail = buatPembatas(3, 60 * 60_000);
const JAWAB = { ok: true, pesan: "Bila email ini terdaftar sebagai pembeli, link untuk membuat kata sandi sudah dikirim. Cek kotak masuk & folder spam. Belum masuk dalam 5 menit? Pakai link pesananmu, atau hubungi admin." };

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  if (!perIp(ip)) return Response.json({ error: "Terlalu banyak percobaan. Coba lagi 15 menit lagi." }, { status: 429 });
  let email: string | null = null;
  try {
    email = normalEmail((await req.json())?.email);
  } catch {}
  if (!email) return Response.json({ error: "Email tidak valid." }, { status: 400 });
  if (!perEmail(email)) return Response.json(JAWAB);

  const redirectTo = `${asalApp(req)}/masuk/sandi`;
  const sv = klienServis();
  try {
    if (sv) {
      const { data: l } = await sv.from("lisensi").select("status,user_id").eq("email", email).maybeSingle();
      if (!l || l.status !== "aktif") return Response.json(JAWAB);
      // Pembeli baru yang belum pernah masuk: kirim email undangan (membuat akunnya sekalian)
      const undang = await sv.auth.admin.inviteUserByEmail(email, { redirectTo });
      if (!undang.error) return Response.json(JAWAB);
    }
    // Supabase mengembalikan galat, bukan melemparnya. Pembeli tetap mendapat jawaban yang sama, admin melihatnya di log.
    const { error } = await klienPublik().auth.resetPasswordForEmail(email, { redirectTo });
    if (error) console.error(JSON.stringify({ tipe: "galat-server", tahap: "lupa-sandi", pesan: error.message.slice(0, 300) }));
  } catch (e) {
    console.error(JSON.stringify({ tipe: "galat-server", tahap: "lupa-sandi", pesan: String(e).slice(0, 300) }));
  }
  return Response.json(JAWAB);
}
