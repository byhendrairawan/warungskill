// Analisis menu (menu engineering): membandingkan seberapa LARIS dan seberapa UNTUNG tiap menu.
// Laris  = porsi terjual ≥ 70% dari rata-rata porsi per menu (aturan umum Kasavana & Smith).
// Untung = untung per porsi ≥ rata-rata untung per porsi (ditimbang dengan jumlah terjual).
import type { Penjualan } from "@/lib/menu";

export type Kelompok = "andalan" | "laris-tipis" | "potensial" | "beban";

export type MenuDianalisis = {
  kunci: string;
  nama: string;
  qty: number;
  omzet: number;
  untung: number;
  hargaRata: number;
  modalRata: number;
  untungPerPorsi: number;
  margin: number; // % untung dari harga
  porsiPersen: number; // pangsa porsi dari semua menu (%)
  kelompok: Kelompok;
  saran: string[];
};

export const KELOMPOK: Record<Kelompok, { nama: string; ringkas: string; warna: string }> = {
  andalan: { nama: "Andalan", ringkas: "Laris & untung besar", warna: "#1F7A3D" },
  "laris-tipis": { nama: "Laris tapi tipis", ringkas: "Banyak dibeli, untungnya kecil", warna: "#A15C00" },
  potensial: { nama: "Potensial", ringkas: "Untung besar, belum laris", warna: "#0B6FA4" },
  beban: { nama: "Perlu dievaluasi", ringkas: "Kurang laris & untung kecil", warna: "#B42318" },
};

const bulat500 = (n: number) => Math.ceil(n / 500) * 500;
const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");

export function analisisMenu(jual: Penjualan[]) {
  const peta = new Map<string, { nama: string; qty: number; omzet: number; modal: number }>();
  for (const r of jual) {
    if (r.jumlah <= 0) continue;
    const kunci = r.menu_id ?? `nama:${r.nama_menu.trim().toLowerCase()}`;
    const m = peta.get(kunci) ?? { nama: r.nama_menu, qty: 0, omzet: 0, modal: 0 };
    m.qty += r.jumlah;
    m.omzet += r.jumlah * Number(r.harga);
    m.modal += r.jumlah * Number(r.modal);
    m.nama = r.nama_menu; // pakai nama terbaru
    peta.set(kunci, m);
  }

  const daftar = [...peta.entries()];
  const totalQty = daftar.reduce((s, [, m]) => s + m.qty, 0);
  const totalUntung = daftar.reduce((s, [, m]) => s + (m.omzet - m.modal), 0);
  const n = daftar.length;
  const rataUntungPorsi = totalQty ? totalUntung / totalQty : 0;
  const batasLaris = n ? (totalQty / n) * 0.7 : 0;
  const modalAda = daftar.some(([, m]) => m.modal > 0);

  const menu: MenuDianalisis[] = daftar.map(([kunci, m]) => {
    const hargaRata = m.omzet / m.qty;
    const modalRata = m.modal / m.qty;
    const untungPerPorsi = hargaRata - modalRata;
    const laris = m.qty >= batasLaris;
    const untungBesar = untungPerPorsi >= rataUntungPorsi;
    const kelompok: Kelompok = laris ? (untungBesar ? "andalan" : "laris-tipis") : untungBesar ? "potensial" : "beban";
    const x = { kunci, nama: m.nama, qty: m.qty, omzet: m.omzet, untung: m.omzet - m.modal, hargaRata, modalRata, untungPerPorsi, margin: hargaRata ? (untungPerPorsi / hargaRata) * 100 : 0, porsiPersen: totalQty ? (m.qty / totalQty) * 100 : 0, kelompok, saran: [] as string[] };
    x.saran = saranUntuk(x, rataUntungPorsi);
    return x;
  });

  const urut: Record<Kelompok, number> = { andalan: 0, "laris-tipis": 1, potensial: 2, beban: 3 };
  menu.sort((a, b) => urut[a.kelompok] - urut[b.kelompok] || b.untung - a.untung);

  return {
    menu,
    totalQty,
    totalUntung,
    rataUntungPorsi,
    batasLaris,
    /** Data minimal supaya perbandingan bermakna */
    cukup: n >= 2 && totalQty >= 20,
    /** Semua modal 0 → untung tidak bisa dihitung (menu belum diisi modalnya) */
    modalKosong: !modalAda,
  };
}

function saranUntuk(m: Omit<MenuDianalisis, "saran">, rataUntung: number): string[] {
  const s: string[] = [];
  if (m.modalRata <= 0) s.push("Modal menu ini masih 0. Isi modalnya di Catat Jualan > Menu supaya untungnya terhitung benar.");
  if (m.untungPerPorsi <= 0) s.push(`Rugi ${rp(-m.untungPerPorsi)} per porsi. Naikkan harga minimal ke ${rp(bulat500(m.modalRata * 1.3))} atau hitung ulang HPP-nya.`);
  switch (m.kelompok) {
    case "andalan":
      s.push("Pertahankan rasa & porsinya. Jadikan menu utama di foto promosi, etalase, dan paling atas di daftar menu.");
      s.push("Jangan diberi diskon besar; pakai menu ini untuk menarik pembeli lalu tawarkan menu lain.");
      break;
    case "laris-tipis": {
      const naik = Math.max(500, Math.min(bulat500(rataUntung - m.untungPerPorsi), bulat500(m.hargaRata * 0.15)));
      s.push(`Banyak yang suka, jadi coba naikkan harga ${rp(naik)} (jadi ${rp(m.hargaRata + naik)}). Pembeli setia biasanya tetap membeli.`);
      s.push("Atau tekan modal: cari bahan lebih murah, sesuaikan porsi, atau ganti kemasan yang lebih hemat.");
      s.push("Jual sebagai paket bersama menu andalan supaya untung per transaksi naik.");
      break;
    }
    case "potensial":
      s.push("Untungnya besar, tinggal dibuat lebih laku: pasang di depan/atas menu, tawarkan saat pembeli memesan, dan unggah fotonya.");
      s.push("Beri harga coba atau bundel dengan menu andalan selama seminggu untuk menarik pembeli baru.");
      break;
    case "beban":
      s.push("Pertimbangkan ganti resep, ubah tampilan & nama, atau hentikan supaya modal dan waktu masak beralih ke menu andalan.");
      s.push("Kalau ingin dipertahankan, buat hanya sesuai pesanan (PO) agar tidak ada sisa.");
      break;
  }
  return s;
}

/** Rentang tanggal N hari terakhir sampai hari ini (YYYY-MM-DD, zona lokal). */
export function rentangHari(n: number, hariIni = new Date()) {
  const f = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const awal = new Date(hariIni.getFullYear(), hariIni.getMonth(), hariIni.getDate() - (n - 1));
  return { awal: f(awal), akhir: f(hariIni) };
}
