// Membuat versi mini foto resep (lebar 320px) untuk daftar & kartu, dijalankan otomatis sebelum build.
// Foto asli (800px) tetap dipakai di halaman detail. Hasil di public/resep/kecil/ tidak disimpan ke git.
import { readdir, mkdir, copyFile, stat } from "node:fs/promises";
import path from "node:path";

const asal = path.join(process.cwd(), "public", "resep");
const tujuan = path.join(asal, "kecil");
await mkdir(tujuan, { recursive: true });

let sharp = null;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.warn("[foto-kecil] sharp tidak tersedia, foto asli disalin apa adanya.");
}

const berkas = (await readdir(asal)).filter((f) => f.endsWith(".webp"));
let dibuat = 0;
for (const f of berkas) {
  const dari = path.join(asal, f);
  const ke = path.join(tujuan, f);
  const sudah = await stat(ke).catch(() => null);
  if (sudah && sudah.mtimeMs >= (await stat(dari)).mtimeMs) continue;
  if (sharp) await sharp(dari).resize({ width: 320, withoutEnlargement: true }).webp({ quality: 70 }).toFile(ke);
  else await copyFile(dari, ke);
  dibuat++;
}
console.log(`[foto-kecil] ${dibuat} dibuat, ${berkas.length} total.`);
