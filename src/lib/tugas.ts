// "Perlu dikerjakan" di Beranda: ringkasan pesanan, stok, dan tagihan yang menunggu.
import { angka, rupiah } from "@/lib/hitung";
import { totalPiutang, type Pesanan } from "@/lib/pesanan";
import { levelStok, type Stok } from "@/lib/stok";

export type Tugas = { k: "pesanan" | "stok" | "piutang"; judul: string; isi: string; href: string; mendesak?: boolean };

export function hitungTugas(pesanan: Pick<Pesanan, "ambil_tgl" | "status" | "total" | "dibayar">[], stok: Pick<Stok, "nama" | "jumlah" | "batas">[], hariIni: string): Tugas[] {
  const t: Tugas[] = [];
  const aktif = pesanan.filter((p) => p.status === "baru");
  const ini = aktif.filter((p) => p.ambil_tgl === hariIni).length;
  const lewat = aktif.filter((p) => p.ambil_tgl < hariIni).length;
  if (ini || lewat)
    t.push({
      k: "pesanan",
      judul: ini ? `${angka(ini)} pesanan diambil hari ini` : `${angka(lewat)} pesanan lewat jadwal`,
      isi: ini && lewat ? `${angka(lewat)} pesanan lain lewat jadwal` : lewat ? "Tandai selesai atau ubah tanggalnya" : "Lihat rekap masak dan jam ambil",
      href: "/jualan/pesanan",
      mendesak: lewat > 0,
    });
  const tipis = stok.filter((s) => levelStok(s) !== "aman");
  const habis = tipis.filter((s) => levelStok(s) === "habis").length;
  if (tipis.length)
    t.push({ k: "stok", judul: habis === tipis.length ? `${angka(habis)} bahan habis` : `${angka(tipis.length)} bahan hampir habis`, isi: tipis.map((s) => s.nama).join(", "), href: "/jualan/stok" });
  // Tagihan pesanan yang sudah diambil; yang belum diambil wajar belum lunas
  const utang = pesanan.filter((p) => p.status === "selesai").map((p) => ({ ...p, total: Number(p.total), dibayar: Number(p.dibayar) }));
  const sisa = totalPiutang(utang);
  if (sisa > 0) {
    const n = utang.filter((p) => p.dibayar < p.total).length;
    t.push({ k: "piutang", judul: `${rupiah(sisa)} belum dibayar`, isi: `${angka(n)} catatan kasbon dan pesanan yang sudah diambil`, href: "/jualan/kasbon" });
  }
  return t;
}
