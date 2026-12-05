import Beranda from "./Beranda";
import { DAFTAR_KARTU } from "@/data/katalog";
import { KATEGORI, type Kategori } from "@/data/kategori";
import { fotoResep } from "@/data/foto-resep";
import { hitungResep } from "@/lib/hitung";

// Beranda hanya butuh segelintir resep. Dulu seluruh katalog (±590 KB) ikut dikirim ke HP; sekarang
// dipilih di server: resep contoh, wakil tiap kategori, dan calon "modal paling kecil" (diurutkan
// ulang di HP memakai harga bahan pengguna).
const berfoto = DAFTAR_KARTU.filter((r) => fotoResep(r.slug));
const CONTOH = DAFTAR_KARTU.find((r) => r.slug === "risol-mayo-sosis") ?? DAFTAR_KARTU[0];
const MODAL_KECIL = [...berfoto].sort((a, b) => hitungResep(a).totalBelanja - hitungResep(b).totalBelanja).slice(0, 24);
const WAKIL = (Object.keys(KATEGORI) as Kategori[])
  .map((k) => ({ k, t: KATEGORI[k].pendek, r: berfoto.find((r) => r.kategori === k) ?? DAFTAR_KARTU.find((r) => r.kategori === k) }))
  .filter((x) => x.r)
  .map((x) => ({ k: x.k, t: x.t, r: x.r! }));

export default function Halaman() {
  return <Beranda contoh={CONTOH} modalKecil={MODAL_KECIL} wakil={WAKIL} jumlah={DAFTAR_KARTU.length} />;
}
