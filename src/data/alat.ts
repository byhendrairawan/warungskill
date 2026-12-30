// Daftar alat & halaman: satu sumber untuk halaman Alat, menu "Lainnya" di Jualan, dan pencarian.
import type { LucideIcon } from "lucide-react";
import { IkonAndalan, IkonBukuKasbon, IkonBukuResep, IkonCekHalal, IkonDompetKeluar, IkonHitungHpp, IkonIde, IkonIzin, IkonJalur, IkonKalenderSobek, IkonKasir, IkonKelas, IkonKeranjangPasar, IkonKulkas, IkonLabelHarga, IkonLabelKemasan, IkonLangganan, IkonLaporan, IkonMentor, IkonNotaPesanan, IkonOjol, IkonPapanMenu, IkonPapanNama, IkonPoster, IkonRencana, IkonStudiKasus, IkonToa, IkonTokoPonsel, IkonToples, IkonTopiKoki, IkonTumpeng, IkonVideo } from "@/components/ikon";

/** `ai` = memakai kuota AI harian. `kata` = kata lain yang mungkin diketik saat mencari. */
export type Alat = { href: string; t: string; d: string; icon: LucideIcon; ai?: boolean; kata?: string };

/** Dikelompokkan menurut pekerjaan pemilik warung, bukan menurut teknologinya. */
export const KELOMPOK_ALAT: { judul: string; isi: Alat[] }[] = [
  {
    judul: "Mulai usaha",
    isi: [
      { href: "/mentor", t: "Jalur Mentor", d: "Enam tahap, dari memilih menu sampai usaha rapi", icon: IkonJalur, kata: "langkah mulai usaha buka bimbingan panduan pemula tugas" },
      { href: "/rencana", t: "Rencana Usaha", d: "Modal awal, untung, dan balik modal", icon: IkonRencana, kata: "business plan planning bisnis proposal target bep" },
      { href: "/alat/ide-usaha", t: "Ide Usaha dari Modal", d: "Punya modal sekian, cocok jualan apa", icon: IkonIde, kata: "mulai jualan apa" },
      { href: "/studi-kasus", t: "Studi Kasus", d: "Kisah nyata dan latihan mengambil keputusan", icon: IkonStudiKasus, kata: "contoh cerita gagal sukses belajar latihan" },
      { href: "/alat/mentor", t: "Tanya Mentor", d: "Jawabannya memakai rencana dan catatan jualanmu", icon: IkonMentor, ai: true, kata: "konsultasi chat bisnis" },
    ],
  },
  {
    judul: "Harga & untung",
    isi: [
      { href: "/hpp", t: "Kalkulator HPP", d: "Modal, harga jual, dan balik modal", icon: IkonHitungHpp, kata: "hitung modal harga pokok produksi margin" },
      { href: "/alat/harga-jual", t: "Harga Ojol, Reseller & Paket", d: "Harga GoFood/GrabFood, titip jual, paket hemat", icon: IkonOjol, kata: "shopeefood gojek grab komisi diskon" },
      { href: "/harga-bahan", t: "Harga Bahan", d: "Per wilayah, atau dari struk belanja", icon: IkonLabelHarga, kata: "pasar struk wilayah" },
      { href: "/jualan/target", t: "Target Harian", d: "Mau untung segini, harus jual berapa porsi", icon: IkonTumpeng, kata: "sasaran omzet" },
    ],
  },
  {
    judul: "Promosi",
    isi: [
      { href: "/alat/desain", t: "Studio Promosi", d: "Gambar promo, PO, paket, dan menu hari ini", icon: IkonPoster, kata: "desain poster gambar feed story" },
      { href: "/alat/konten", t: "Caption & Ide Video", d: "Untuk Instagram, TikTok, dan status WA", icon: IkonToa, ai: true, kata: "konten hashtag posting" },
      { href: "/alat/kalender", t: "Kalender Konten 30 Hari", d: "Mau posting apa besok, termasuk hari besar", icon: IkonKalenderSobek, kata: "jadwal posting lebaran ramadan" },
      { href: "/alat/nama-usaha", t: "Cari Nama Usaha", d: "Ide nama dan tagline", icon: IkonPapanNama, ai: true, kata: "merek brand" },
    ],
  },
  {
    judul: "Dapur & kemasan",
    isi: [
      { href: "/alat/belanja", t: "Belanja Gabungan", d: "Satu daftar belanja untuk beberapa menu", icon: IkonKeranjangPasar, kata: "daftar belanja pasar" },
      { href: "/resep/dari-bahan", t: "Masak dari Bahan di Rumah", d: "Centang bahan yang ada, muncul resepnya", icon: IkonKulkas, kata: "sisa kulkas" },
      { href: "/alat/label", t: "Label Kemasan", d: "Komposisi, kedaluwarsa, dan nomor PIRT", icon: IkonLabelKemasan, kata: "stiker expired" },
    ],
  },
  {
    judul: "Izin usaha",
    isi: [
      { href: "/alat/izin", t: "Panduan Izin Usaha", d: "Cara urus NIB, PIRT, dan halal", icon: IkonIzin, kata: "oss bpom sertifikat" },
      { href: "/alat/halal", t: "Asisten Halal", d: "Cek bahan berisiko dan syarat self-declare", icon: IkonCekHalal, kata: "sertifikat bpjph" },
    ],
  },
  {
    judul: "Tanya & belajar",
    isi: [
      { href: "/kelas", t: "Kelas", d: "Materi video dan ebook, dari resep sampai jualan", icon: IkonKelas, kata: "belajar kursus ebook" },
      { href: "/kelas/video", t: "Video Singkat", d: "Ojol, promo, ayam geprek, sambal, pentol, dimsum", icon: IkonVideo },
      { href: "/alat/tanya-resep", t: "Tanya Resep", d: "Ganti bahan, tekan modal, ubah porsi", icon: IkonTopiKoki, ai: true, kata: "chat koki gagal" },
    ],
  },
];

/** Halaman usaha harian yang tidak punya tab sendiri di Jualan. `pendek` = nama di tab saat sedang dibuka. */
export const ALAT_JUALAN: (Alat & { pendek?: string })[] = [
  { href: "/jualan/kasbon", t: "Kasbon", d: "Siapa berutang berapa, bayar sebagian, ingatkan", icon: IkonBukuKasbon, kata: "utang hutang piutang bon tagih belum bayar" },
  { href: "/jualan/pelanggan", t: "Pelanggan", d: "Nomor WA, pelanggan setia, kirim promo", icon: IkonLangganan, kata: "kontak langganan" },
  { href: "/jualan/stok", t: "Stok", d: "Bahan menipis & daftar belanja", icon: IkonToples, kata: "bahan habis persediaan" },
  { href: "/jualan/pengeluaran", t: "Pengeluaran", pendek: "Keluar", d: "Belanja, gas, sewa, gaji", icon: IkonDompetKeluar, kata: "biaya uang keluar" },
  { href: "/jualan/menu", t: "Menu jualan", pendek: "Menu", d: "Nama, harga jual & modal tiap menu", icon: IkonPapanMenu, kata: "produk dagangan" },
  { href: "/jualan/target", t: "Target", d: "Mau untung segini, jual berapa porsi", icon: IkonTumpeng },
  { href: "/jualan/analisis", t: "Analisis menu", pendek: "Analisis", d: "Menu laris vs menu paling untung", icon: IkonAndalan, kata: "terlaris" },
];

const LAIN: Alat[] = [
  { href: "/jualan", t: "Catat jualan", d: "Kasir cepat dan rekap harian", icon: IkonKasir, kata: "kasir pos transaksi qris struk tutup" },
  { href: "/jualan/pesanan", t: "Pesanan PO", d: "Jadwal ambil, DP, rekap masak, nota", icon: IkonNotaPesanan, kata: "preorder dp nota invoice penawaran katering" },
  { href: "/jualan/laporan", t: "Laporan", d: "Uang masuk, uang keluar, untung bersih", icon: IkonLaporan, kata: "keuangan bulanan excel omzet" },
  { href: "/jualan/laporan/kur", t: "Laporan untuk KUR", d: "PDF keuangan untuk dibawa ke bank", icon: IkonLaporan, kata: "pinjaman modal bank kredit" },
  { href: "/toko-saya", t: "Toko online", d: "Link toko, pesanan masuk ke WhatsApp", icon: IkonTokoPonsel, kata: "website link qris" },
  { href: "/resep", t: "Resep siap jual", d: "Lengkap dengan modal dan harga jual", icon: IkonBukuResep, kata: "masakan menu" },
];

/** Semua halaman untuk pencarian, tanpa alamat kembar */
export const SEMUA_ALAT: Alat[] = [...LAIN, ...ALAT_JUALAN, ...KELOMPOK_ALAT.flatMap((k) => k.isi)].filter((a, i, d) => d.findIndex((b) => b.href === a.href) === i);
