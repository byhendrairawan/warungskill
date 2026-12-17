// Membuat semua berkas ikon app dari public/icon.svg (jalankan manual bila logo diubah):
//   node scripts/buat-ikon.mjs
// Hasil: public/ikon-192.png, ikon-512.png, ikon-maskable-512.png, src/app/icon.svg,
// src/app/apple-icon.png (180px, persegi penuh karena iPhone membulatkan sendiri), src/app/favicon.ico.
// Ingat juga menyamakan components/Logo.tsx.
import { readFile, writeFile, copyFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile("public/icon.svg", "utf8");
const latar = svg.match(/<rect width="512" height="512" rx="\d+" (fill="[^"]+")\/>/);
if (!latar) throw new Error("Bentuk public/icon.svg tidak dikenali: butuh <rect width=512 height=512 rx=.. fill=..> sebagai latar");
const penuh = svg.replace(latar[0], `<rect width="512" height="512" ${latar[1]}/>`);
// Maskable: latar penuh, gambar diperkecil 80% supaya aman dipotong bulat/lengkung oleh Android
const maskable = penuh.replace(/(<rect width="512" height="512" fill="[^"]+"\/>)([\s\S]*)<\/svg>/, '$1<g transform="translate(51.2 51.2) scale(.8)">$2</g></svg>');

const png = (src, s) => sharp(Buffer.from(src), { density: 384 }).resize(s, s).png({ compressionLevel: 9, palette: true, quality: 95 }).toBuffer();
await writeFile("public/ikon-192.png", await png(svg, 192));
await writeFile("public/ikon-512.png", await png(svg, 512));
await writeFile("public/ikon-maskable-512.png", await png(maskable, 512));
await writeFile("src/app/apple-icon.png", await png(penuh, 180));
await copyFile("public/icon.svg", "src/app/icon.svg");

// favicon.ico berisi PNG 16, 32, 48
const ukuran = [16, 32, 48];
const isi = await Promise.all(ukuran.map((s) => sharp(Buffer.from(svg), { density: 384 }).resize(s, s).png().toBuffer()));
const kepala = Buffer.alloc(6);
kepala.writeUInt16LE(1, 2);
kepala.writeUInt16LE(isi.length, 4);
let posisi = 6 + 16 * isi.length;
const daftar = isi.map((b, i) => {
  const e = Buffer.alloc(16);
  e[0] = ukuran[i];
  e[1] = ukuran[i];
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(b.length, 8);
  e.writeUInt32LE(posisi, 12);
  posisi += b.length;
  return e;
});
await writeFile("src/app/favicon.ico", Buffer.concat([kepala, ...daftar, ...isi]));
console.log("Ikon dibuat ulang dari public/icon.svg");
