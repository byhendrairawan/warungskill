// Evaluasi mingguan tanpa AI: tujuh hari terakhir (sampai kemarin) dibanding tujuh hari sebelumnya dan Rencana Usaha.
import { angka, rupiah } from "@/lib/hitung";
import type { Penjualan } from "@/lib/menu";
import { tambahHari } from "@/lib/pesanan";
import { rencanaTerisi, type Rencana } from "@/lib/rencana";

export type JualRingkas = Pick<Penjualan, "tanggal" | "nama_menu" | "jumlah" | "harga" | "modal">;
export type Temuan = { k: string; nada: "sukses" | "peringatan" | "bahaya"; judul: string; isi: string; href: string; aksi: string };

function rekap(jual: JualRingkas[]) {
  const omzet = jual.reduce((s, r) => s + r.jumlah * Number(r.harga), 0);
  const modal = jual.reduce((s, r) => s + r.jumlah * Number(r.modal), 0);
  const porsi = jual.reduce((s, r) => s + r.jumlah, 0);
  const hari = new Set(jual.filter((r) => r.jumlah > 0).map((r) => r.tanggal)).size;
  return { omzet, untung: omzet - modal, porsi, hari, porsiHari: hari ? porsi / hari : 0 };
}

export function evaluasiMinggu(jual: JualRingkas[], adaPengeluaran: boolean, rencana: Rencana | null, hariIni: string) {
  const [awal, akhir, awalLalu] = [tambahHari(hariIni, -7), tambahHari(hariIni, -1), tambahHari(hariIni, -14)];
  const minggu = jual.filter((r) => r.tanggal >= awal && r.tanggal <= akhir);
  const ini = rekap(minggu);
  const lalu = rekap(jual.filter((r) => r.tanggal >= awalLalu && r.tanggal < awal));
  if (!jual.some((r) => r.jumlah > 0 && r.tanggal < hariIni)) return null; // belum pernah jualan (atau baru hari ini)
  const t: Temuan[] = [];

  if (ini.hari === 0) {
    t.push({ k: "berhenti", nada: "peringatan", judul: "Tidak ada catatan minggu ini", isi: "Kalau tetap jualan, catat walaupun hanya totalnya. Kalau sedang berhenti, tentukan tanggal mulai lagi.", href: "/jualan", aksi: "Catat jualan" });
    return { awal, akhir, ini, lalu, temuan: t };
  }

  const perMenu = new Map<string, { porsi: number; omzet: number; modal: number }>();
  for (const r of minggu) {
    if (r.jumlah <= 0) continue;
    const m = perMenu.get(r.nama_menu) ?? { porsi: 0, omzet: 0, modal: 0 };
    m.porsi += r.jumlah;
    m.omzet += r.jumlah * Number(r.harga);
    m.modal += r.jumlah * Number(r.modal);
    perMenu.set(r.nama_menu, m);
  }
  const menu = [...perMenu.entries()].map(([nama, m]) => ({ nama, ...m }));
  const rugi = menu.filter((m) => m.modal > m.omzet).sort((a, b) => a.omzet - a.modal - (b.omzet - b.modal))[0];
  const tanpaModal = menu.filter((m) => m.modal <= 0);
  const margin = ini.omzet > 0 ? ini.untung / ini.omzet : 0;

  if (rugi) t.push({ k: "rugi", nada: "bahaya", judul: `${rugi.nama} dijual rugi`, isi: `Minggu ini rugi ${rupiah(rugi.modal - rugi.omzet)} dari ${angka(rugi.porsi)} porsi. Naikkan harganya atau hentikan dulu.`, href: "/jualan/menu", aksi: "Ubah harga menu" });
  if (tanpaModal.length) t.push({ k: "modal-kosong", nada: "peringatan", judul: `Modal ${tanpaModal.length === 1 ? tanpaModal[0].nama : `${angka(tanpaModal.length)} menu`} belum diisi`, isi: "Untungnya terlihat lebih besar dari sebenarnya. Isi modalnya dari hitungan HPP.", href: "/jualan/menu", aksi: "Isi modal menu" });
  else if (!rugi && margin < 0.4) t.push({ k: "tipis", nada: "peringatan", judul: "Untungnya tipis", isi: `Dari tiap Rp10.000 yang masuk, untungnya ${rupiah(margin * 10000)} sebelum biaya lain. Lihat menu mana yang menariknya turun.`, href: "/jualan/analisis", aksi: "Buka Analisis Menu" });
  if (ini.hari < 4) t.push({ k: "jarang", nada: "peringatan", judul: `Baru ${angka(ini.hari)} hari tercatat`, isi: "Catat minimal 4 hari seminggu supaya hari ramai dan sepi kelihatan.", href: "/jualan", aksi: "Catat jualan" });
  if (lalu.hari >= 3 && ini.hari >= 3 && lalu.porsiHari > 0) {
    const beda = Math.round((ini.porsiHari / lalu.porsiHari - 1) * 100);
    if (beda <= -20) t.push({ k: "turun", nada: "peringatan", judul: `Laku per hari turun ${angka(-beda)}%`, isi: `Dari ${angka(lalu.porsiHari)} jadi ${angka(ini.porsiHari)} porsi. Hubungi pembeli lama dulu sebelum membuat diskon.`, href: "/jualan/pelanggan", aksi: "Buka pelanggan" });
    else if (beda >= 20 && !rugi) t.push({ k: "naik", nada: "sukses", judul: `Laku per hari naik ${angka(beda)}%`, isi: "Tambah masakan sekitar 10% dulu. Tambah lagi kalau habis tiga hari berturut-turut.", href: "/jualan/stok", aksi: "Cek stok bahan" });
  }
  if (rencana && rencanaTerisi(rencana) && ini.hari >= 3 && ini.porsiHari < rencana.porsi * 0.6)
    t.push({ k: "bawah-rencana", nada: "peringatan", judul: "Masih di bawah rencana", isi: `Rencanamu ${angka(rencana.porsi)} porsi sehari, kenyataannya ${angka(ini.porsiHari)}. Ganti angka di rencana dengan yang nyata, lalu lihat apakah masih untung.`, href: "/rencana", aksi: "Sesuaikan rencana" });
  if (!adaPengeluaran) t.push({ k: "pengeluaran", nada: "peringatan", judul: "Pengeluaran belum dicatat", isi: "Untung di sini baru dari modal menu. Belum dikurangi bensin, sewa, dan biaya lain.", href: "/jualan/pengeluaran", aksi: "Catat pengeluaran" });
  if (!t.length) t.push({ k: "bagus", nada: "sukses", judul: "Minggu ini berjalan baik", isi: "Pertahankan jam buka dan rasanya. Minggu depan ubah satu hal saja supaya tahu pengaruhnya.", href: "/jualan/analisis", aksi: "Lihat menu andalan" });
  return { awal, akhir, ini, lalu, temuan: t };
}
export type HasilEvaluasi = NonNullable<ReturnType<typeof evaluasiMinggu>>;
