// Katalog resep ringkas sebagai satu berkas statis. Dulu daftar ini (±590 KB) ikut tertanam di setiap
// halaman yang memakainya (Resep, HPP, Favorit, Belanja, dll.) dan diunduh ulang tiap pindah halaman.
// Sekarang diunduh sekali, disimpan cache browser & service worker, lalu dipakai bersama.
import { DAFTAR_KARTU } from "@/data/katalog";

export const dynamic = "force-static";

export function GET() {
  return Response.json(DAFTAR_KARTU);
}
