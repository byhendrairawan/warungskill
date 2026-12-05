// Menerima laporan error dari browser dan menuliskannya ke log Vercel sebagai satu baris JSON.
// Cari di Vercel > Project warungskill > Logs dengan kata "galat-klien" atau kode laporannya.
import { bersihkanLaporan } from "@/lib/laporan-galat";
import { buatPembatas } from "@/lib/batas-laju";

const MAKS_BYTE = 8_000;
const bolehLapor = buatPembatas(30, 10 * 60 * 1000); // per IP

export async function POST(req: Request) {
  // Hanya dari halaman WarungSkill sendiri
  const asal = req.headers.get("origin");
  if (asal && asal !== new URL(req.url).origin) return new Response(null, { status: 403 });
  if (Number(req.headers.get("content-length") ?? 0) > MAKS_BYTE) return new Response(null, { status: 413 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "?";
  if (!bolehLapor(ip)) return new Response(null, { status: 429 });

  const teks = await req.text().catch(() => "");
  if (teks.length > MAKS_BYTE) return new Response(null, { status: 413 });
  let isi: unknown;
  try {
    isi = JSON.parse(teks);
  } catch {
    return new Response(null, { status: 400 });
  }
  const lap = bersihkanLaporan(isi);
  if (!lap) return new Response(null, { status: 400 });

  console.error(
    JSON.stringify({
      tipe: "galat-klien",
      ...lap,
      ua: (req.headers.get("user-agent") ?? "").slice(0, 200),
      rilis: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7),
    }),
  );
  return new Response(null, { status: 204 });
}
