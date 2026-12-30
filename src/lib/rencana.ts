// Rencana usaha: dari jawaban singkat siswa jadi modal awal, tiga keadaan (sepi, biasa, ramai), balik modal,
// dan peringatan. Semua angka perkiraan; tidak ada yang dijanjikan ke siswa.
import { angka, bulatKeAtas, hargaSaran, rupiah } from "@/lib/hitung";
import { statusModal } from "@/lib/hpp";

export type CaraJual = "po" | "lapak" | "titip" | "ojol";
export const CARA_JUAL: Record<CaraJual, { t: string; d: string; komisi: number }> = {
  po: { t: "Pesan dulu (PO)", d: "Masak sesuai pesanan, hampir tidak ada sisa", komisi: 0 },
  lapak: { t: "Lapak atau warung", d: "Jual langsung di tempat, ada risiko sisa", komisi: 0 },
  titip: { t: "Titip di warung", d: "Pemilik warung mengambil bagian", komisi: 15 },
  ojol: { t: "GoFood, GrabFood", d: "Aplikasi memotong komisi", komisi: 20 },
};

export type Rencana = {
  menu: string;
  /** Slug resep asal, kosong bila diisi sendiri */
  resep: string;
  satuan: string;
  hpp: number;
  harga: number;
  /** Porsi sekali masak */
  hasil: number;
  menitMasak: number;
  /** Uang yang benar-benar tersedia untuk usaha */
  modal: number;
  /** Uang untuk alat yang masih harus dibeli */
  alat: number;
  /** Kunci alat resep yang belum punya, dipisah koma */
  alatBeli: string;
  belanja: number;
  /** Spanduk, kemasan contoh, izin, ongkos kecil sebelum buka */
  lain: number;
  biayaBulanan: number;
  cara: CaraJual;
  komisi: number;
  hariJualan: number;
  jamPerHari: number;
  /** Perkiraan porsi laku di hari biasa */
  porsi: number;
  /** Untung bersih yang diinginkan per bulan */
  target: number;
  pembeli: string;
  pesaing: string;
};

export const RENCANA_KOSONG: Rencana = {
  menu: "", resep: "", satuan: "porsi", hpp: 0, harga: 0, hasil: 20, menitMasak: 60, modal: 500000, alat: 0, alatBeli: "", belanja: 0, lain: 0,
  biayaBulanan: 0, cara: "po", komisi: 0, hariJualan: 26, jamPerHari: 4, porsi: 20, target: 1000000, pembeli: "", pesaing: "",
};

const TEKS: Partial<Record<keyof Rencana, number>> = { menu: 100, resep: 100, satuan: 30, pembeli: 200, pesaing: 200, alatBeli: 600 };
const MAKS: Partial<Record<keyof Rencana, number>> = { hariJualan: 31, jamPerHari: 24, komisi: 90, hasil: 100_000, porsi: 100_000, menitMasak: 10_000 };

/** Data dari penyimpanan bisa rusak atau dari versi lama: ambil yang masuk akal saja. */
export function rapikanRencana(x: unknown): Rencana {
  const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const r: Record<string, unknown> = { ...RENCANA_KOSONG };
  for (const [k, awal] of Object.entries(RENCANA_KOSONG)) {
    const v = o[k];
    if (typeof awal === "number") {
      if (typeof v === "number" && Number.isFinite(v)) r[k] = Math.min(Math.max(v, 0), MAKS[k as keyof Rencana] ?? 10_000_000_000);
    } else if (typeof v === "string") r[k] = v.slice(0, TEKS[k as keyof Rencana] ?? 100);
  }
  if (!Object.hasOwn(CARA_JUAL, r.cara as string)) r.cara = "po";
  return r as Rencana;
}

/** Cukup untuk dihitung? */
export const rencanaTerisi = (r: Rencana) => !!r.menu.trim() && r.hpp > 0 && r.harga > 0 && r.porsi > 0 && r.hariJualan > 0;

export type Keadaan = { k: "sepi" | "biasa" | "ramai"; t: string; porsi: number; sisa: number; untungHari: number; untungBulan: number; balikModal: number | null };
export type Peringatan = { k: string; nada: "bahaya" | "peringatan"; judul: string; isi: string; href?: string; aksi?: string };

export function hitungRencana(r: Rencana) {
  const terima = r.harga * (1 - r.komisi / 100);
  const untungPorsi = terima - r.hpp;
  const hari = Math.max(1, r.hariJualan);
  const biayaHari = r.biayaBulanan / hari;
  const modalPakai = r.alat + r.belanja + r.lain;
  const cadangan = r.modal - modalPakai;
  /** Patokan: cukup untuk belanja dua kali masak lagi ditambah biaya tetap satu bulan */
  const cadanganAman = 2 * r.hasil * r.hpp + r.biayaBulanan;
  /** Porsi paling banyak yang sempat dimasak dalam jam kerja sehari */
  const kapasitas = r.menitMasak > 0 && r.jamPerHari > 0 && r.hasil > 0 ? Math.floor((r.jamPerHari * 60) / r.menitMasak) * r.hasil : 0;

  const keadaan = ([["sepi", "Sepi", 0.5], ["biasa", "Biasa", 1], ["ramai", "Ramai", 1.5]] as const).map(([k, t, f]): Keadaan => {
    const mau = Math.max(1, Math.round(r.porsi * f));
    const porsi = k === "ramai" && kapasitas > 0 ? Math.max(Math.min(mau, kapasitas), Math.min(r.porsi, mau)) : mau;
    // Hari sepi: masakan sudah terlanjur dibuat untuk hari biasa, jadi sisanya ikut rugi. PO dimasak sesuai pesanan.
    const sisa = k === "sepi" && r.cara !== "po" ? Math.max(0, r.porsi - porsi) : 0;
    const untungHari = porsi * untungPorsi - sisa * r.hpp - biayaHari;
    return { k, t, porsi, sisa, untungHari, untungBulan: untungHari * hari, balikModal: untungHari > 0 ? Math.ceil(modalPakai / untungHari - 1e-9) : null };
  });
  const [sepi, biasa] = keadaan;
  const perluPorsi = (untung: number) => (untungPorsi > 0 ? Math.ceil((untung / hari + biayaHari) / untungPorsi - 1e-9) : null);
  /** Harga jual supaya setelah potongan komisi masih ada untung 40% dari uang yang diterima */
  const hargaAman = bulatKeAtas(hargaSaran(r.hpp, 40) / (1 - Math.min(r.komisi, 90) / 100), 500);
  return {
    terima, untungPorsi, biayaHari, modalPakai, cadangan, cadanganAman, kapasitas, keadaan,
    porsiImpas: perluPorsi(0),
    porsiTarget: perluPorsi(r.target),
    hargaAman,
    untungPerJam: r.jamPerHari > 0 ? biasa.untungHari / r.jamPerHari : null,
    /** Bila sepi terus: berapa hari jualan sampai uang cadangan habis. null = tidak rugi saat sepi. */
    tahanSepi: sepi.untungHari < 0 ? Math.max(0, Math.floor(cadangan / -sepi.untungHari)) : null,
    status: statusModal(r.hpp, terima),
  };
}
export type HasilRencana = ReturnType<typeof hitungRencana>;

/** Hal yang harus dibereskan, dari yang paling berbahaya */
export function periksaRencana(r: Rencana, h: HasilRencana = hitungRencana(r)): Peringatan[] {
  if (!rencanaTerisi(r)) return [];
  const p: Peringatan[] = [];
  const setelahKomisi = r.komisi > 0 ? ` setelah dipotong ${angka(r.komisi)}%` : "";
  if (h.untungPorsi <= 0)
    p.push({ k: "rugi", nada: "bahaya", judul: "Harga jual di bawah modal", isi: `Yang kamu terima ${rupiah(h.terima)}${setelahKomisi}, padahal modalnya ${rupiah(r.hpp)}. Makin laku makin rugi. Naikkan harga ke sekitar ${rupiah(h.hargaAman)}, atau kecilkan modalnya dulu.`, href: "/hpp", aksi: "Hitung ulang HPP" });
  else if (h.status && h.status.tingkat !== "sehat")
    p.push({ k: "tipis", nada: h.status.tingkat === "bahaya" ? "bahaya" : "peringatan", judul: "Untung per porsi tipis", isi: `Modal memakan ${angka(h.status.persen)}% dari uang yang kamu terima. Patokan yang aman paling banyak 45%, karena masih ada bahan terbuang dan biaya kecil lain. Harga yang lebih aman sekitar ${rupiah(h.hargaAman)}.`, href: "/alat/harga-jual", aksi: "Hitung harga jual" });
  if (h.cadangan < 0)
    p.push({ k: "modal", nada: "bahaya", judul: `Modal kurang ${rupiah(-h.cadangan)}`, isi: `Alat, belanja pertama, dan persiapan butuh ${rupiah(h.modalPakai)}. Pinjam alat dulu, pilih menu yang lebih sederhana, atau mulai dari PO dengan DP. Jangan menutupnya dengan pinjaman online.`, href: "/alat/ide-usaha", aksi: "Cari menu yang muat di modalmu" });
  else if (h.cadangan < h.cadanganAman)
    p.push({ k: "cadangan", nada: "peringatan", judul: "Uang cadangan belum aman", isi: `Sisa modal ${rupiah(h.cadangan)}. Sebaiknya ada ${rupiah(h.cadanganAman)}, cukup untuk belanja dua kali masak lagi${r.biayaBulanan > 0 ? " dan biaya tetap sebulan" : ""}, karena minggu pertama jarang langsung ramai.` });
  if (h.untungPorsi > 0) {
    if (h.keadaan[1].untungHari <= 0)
      p.push({ k: "biasa-rugi", nada: "bahaya", judul: "Hari biasa pun belum menutup biaya", isi: `Biaya tetapmu ${rupiah(h.biayaHari)} per hari jualan. Kamu perlu laku ${angka(h.porsiImpas!)} ${r.satuan} sehari hanya untuk impas, sedangkan perkiraanmu ${angka(r.porsi)}. Tunda sewa tempat atau gaji sampai jualannya terbukti.` });
    else if (h.keadaan[0].untungHari < 0)
      p.push({ k: "sepi-rugi", nada: "peringatan", judul: "Kalau sepi, kamu rugi", isi: `Hari sepi rugi ${rupiah(-h.keadaan[0].untungHari)}.${h.cadangan >= 0 ? ` Bila sepi terus, uang cadangan habis setelah ${angka(h.tahanSepi!)} hari jualan.` : ""} ${r.cara === "po" ? "Tekan biaya tetapnya dulu." : "Masak lebih sedikit di minggu pertama, atau mulai dari PO supaya tidak ada sisa."}` });
    if (r.target > 0 && h.kapasitas > 0 && h.porsiTarget! > h.kapasitas)
      p.push({ k: "berat", nada: "peringatan", judul: "Target terlalu berat dikerjakan sendiri", isi: `Target ${rupiah(r.target)} sebulan butuh ${angka(h.porsiTarget!)} ${r.satuan} sehari. Dengan ${angka(r.jamPerHari)} jam, kamu sanggup memasak sekitar ${angka(h.kapasitas)}. Turunkan target untuk tiga bulan pertama, atau pilih menu yang untung per porsinya lebih besar.` });
    else if (r.target > 0 && h.porsiTarget! > r.porsi)
      p.push({ k: "target", nada: "peringatan", judul: "Target belum cocok dengan perkiraan laku", isi: `Untuk ${rupiah(r.target)} sebulan kamu perlu menjual ${angka(h.porsiTarget!)} ${r.satuan} sehari, sedangkan perkiraanmu ${angka(r.porsi)}. Pakai angka perkiraan sebagai target awal, lalu naikkan setelah terbukti laku.` });
    if (h.kapasitas > 0 && r.porsi > h.kapasitas)
      p.push({ k: "kapasitas", nada: "peringatan", judul: "Waktu masak tidak cukup", isi: `Dengan ${angka(r.jamPerHari)} jam sehari kamu sanggup sekitar ${angka(h.kapasitas)} ${r.satuan}, sedangkan rencanamu ${angka(r.porsi)}.` });
    const bm = h.keadaan[1].balikModal;
    if (bm !== null && bm > 26 * 6) p.push({ k: "lama", nada: "peringatan", judul: "Balik modalnya lama", isi: `Di hari biasa baru balik modal setelah ${angka(bm)} hari jualan. Kurangi alat yang dibeli baru di awal.` });
  }
  return p.sort((a, b) => Number(b.nada === "bahaya") - Number(a.nada === "bahaya"));
}

/** Kesimpulan satu kalimat: boleh jalan, perbaiki dulu, atau jangan dulu */
export function nilaiRencana(r: Rencana): { k: "kosong" | "jangan" | "perbaiki" | "siap"; t: string } {
  if (!rencanaTerisi(r)) return { k: "kosong", t: "Isi menu, modal per porsi, dan harga jual dulu." };
  const p = periksaRencana(r);
  if (p.some((x) => x.nada === "bahaya")) return { k: "jangan", t: "Jangan belanja dulu. Ada yang harus dibereskan." };
  if (p.length) return { k: "perbaiki", t: "Boleh uji coba kecil sambil membereskan catatan di bawah." };
  return { k: "siap", t: "Hitungannya masuk akal. Lanjut ke uji coba masak." };
}
