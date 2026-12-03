// Logika desain promosi yang tidak butuh AI: ukuran ekspor, bank tulisan per tujuan,
// format harga, penyesuaian ukuran huruf, dan caption siap salin.

export const FORMAT = [
  { k: "feed", n: "Feed IG 4:5", w: 1080, h: 1350, ket: "Paling luas di beranda Instagram & Facebook" },
  { k: "story", n: "Story / Status WA", w: 1080, h: 1920, ket: "Story IG, Status WA, TikTok" },
  { k: "kotak", n: "Kotak 1:1", w: 1080, h: 1080, ket: "Katalog WA, Marketplace, GoFood/GrabFood" },
  { k: "brosur", n: "Poster Menu A4", w: 1240, h: 1754, ket: "Dicetak A4 atau dikirim sebagai daftar menu" },
  { k: "papan", n: "Layar / Papan 16:9", w: 1920, h: 1080, ket: "TV di warung, banner Facebook, YouTube" },
  { k: "spanduk", n: "Spanduk 3:1", w: 2400, h: 800, ket: "Cetak spanduk gerobak/booth 3×1 m" },
  { k: "stiker", n: "Stiker Label", w: 800, h: 800, ket: "Stiker bulat kemasan, latar transparan" },
] as const;
export type FormatK = (typeof FORMAT)[number]["k"];

/** Area atas & bawah Story yang tertutup nama akun, tombol balas, dsb. */
export const AMAN_STORY = { atas: 250, bawah: 340 };

export const GAYA = [
  { k: "foto", n: "Foto penuh" },
  { k: "bagi", n: "Foto + panel" },
  { k: "bingkai", n: "Poster" },
  { k: "menu", n: "Daftar menu" },
] as const;
export type GayaK = (typeof GAYA)[number]["k"];

export const TEMA = [
  { n: "Cabai", bg: "#C8232C", fg: "#FFFFFF", aksen: "#FFD23F", aksenFg: "#2A0A0B", panel: "#FFF4E6", panelFg: "#2A0A0B", terang: false },
  { n: "Kunyit", bg: "#FFB703", fg: "#2B1700", aksen: "#C8232C", aksenFg: "#FFFFFF", panel: "#FFFFFF", panelFg: "#2B1700", terang: true },
  { n: "Daun", bg: "#17613D", fg: "#FFFFFF", aksen: "#FFC83D", aksenFg: "#1D1400", panel: "#F2F8EF", panelFg: "#0D3822", terang: false },
  { n: "Kopi", bg: "#3B2418", fg: "#FFF6EA", aksen: "#F4A259", aksenFg: "#2A140A", panel: "#FBF1E4", panelFg: "#3B2418", terang: false },
  { n: "Arang", bg: "#141414", fg: "#FFFFFF", aksen: "#FF7A1A", aksenFg: "#141414", panel: "#F5F0E8", panelFg: "#141414", terang: false },
  { n: "Stroberi", bg: "#F7C6D0", fg: "#4A1027", aksen: "#D6336C", aksenFg: "#FFFFFF", panel: "#FFFFFF", panelFg: "#4A1027", terang: true },
] as const;
export type Tema = (typeof TEMA)[number];

export const TUJUAN = [
  { k: "andalan", n: "Menu andalan" },
  { k: "promo", n: "Promo / diskon" },
  { k: "baru", n: "Menu baru" },
  { k: "po", n: "Buka PO" },
  { k: "paket", n: "Paket hemat" },
  { k: "buka", n: "Info buka" },
] as const;
export type TujuanK = (typeof TUJUAN)[number]["k"];

/** Label kolom tanggal/keterangan waktu per tujuan. null = kolom disembunyikan. */
export const LABEL_WAKTU: Record<TujuanK, { label: string; ph: string } | null> = {
  andalan: null,
  promo: { label: "Promo berlaku sampai", ph: "mis. Minggu, 14 Des" },
  baru: null,
  po: { label: "PO ditutup", ph: "mis. Jumat, 12 Des" },
  paket: null,
  buka: { label: "Jam buka", ph: "mis. 10.00–21.00" },
};

type Bank = { judul: string[]; subjudul: string[]; badge: string[]; ajakan: string[] };

// {menu}, {usaha}, {waktu} diganti otomatis. Kalimat dengan {waktu} hanya dipakai bila waktu diisi.
const BANK: Record<TujuanK, Bank> = {
  andalan: {
    judul: ["{menu}", "{menu}", "{menu} Juara"],
    subjudul: ["Dibuat fresh setiap hari", "Sekali coba, pasti nambah", "Favorit pelanggan setia kami", "Bahan pilihan, rasa bikin nagih"],
    badge: ["Menu Andalan", "Best Seller", "Paling Laris"],
    ajakan: ["Pesan sekarang via WA", "Chat aja, kami siapkan", "Order sekarang, bisa diantar"],
  },
  promo: {
    judul: ["{menu}", "Promo {menu}", "{menu}"],
    subjudul: ["Cuma sampai {waktu}", "Stok terbatas, jangan sampai kehabisan", "Harga spesial selama persediaan ada", "Berlaku sampai {waktu}"],
    badge: ["Promo Hari Ini", "Harga Spesial", "Diskon"],
    ajakan: ["Amankan sekarang", "Pesan sebelum kehabisan", "Chat WA sekarang"],
  },
  baru: {
    judul: ["{menu}", "Kenalan Sama {menu}", "{menu}"],
    subjudul: ["Rasa baru yang wajib kamu coba", "Akhirnya hadir juga!", "Cobain duluan, kasih tahu rasanya", "Resep baru, langsung jadi favorit"],
    badge: ["Menu Baru", "Baru Rilis", "Wajib Coba"],
    ajakan: ["Cobain sekarang", "Pesan via WA", "Order yang pertama"],
  },
  po: {
    judul: ["{menu}", "PO {menu}", "{menu}"],
    subjudul: ["PO ditutup {waktu}", "Kuota terbatas, pesan dari sekarang", "Dimasak saat dipesan, dijamin fresh", "Tutup {waktu}, jangan sampai telat"],
    badge: ["Open PO", "Pre-Order Dibuka", "PO Batch Baru"],
    ajakan: ["Isi PO via WA", "Daftar PO sekarang", "Ikut PO sekarang"],
  },
  paket: {
    judul: ["Paket {menu}", "{menu}", "Paket Kenyang {menu}"],
    subjudul: ["Pas buat makan bareng keluarga", "Cocok untuk arisan & acara kantor", "Isi lengkap, harga bersahabat", "Lebih hemat dibanding beli satuan"],
    badge: ["Paket Hemat", "Paket Kenyang", "Lebih Hemat"],
    ajakan: ["Pesan paketnya sekarang", "Order untuk acaramu", "Chat WA untuk pesan"],
  },
  buka: {
    judul: ["Kami Buka!", "{usaha} Buka Hari Ini", "Sudah Buka!"],
    subjudul: ["Jam buka {waktu}", "Siap melayani pesananmu hari ini", "Mampir atau pesan antar, bebas!", "Buka {waktu}, yuk mampir"],
    badge: ["Buka Hari Ini", "Sudah Buka", "Siap Antar"],
    ajakan: ["Pesan via WA", "Mampir sekarang", "Order sekarang"],
  },
};

export type Tulisan = { judul: string; subjudul: string; badge: string; ajakan: string };

function isi(teks: string, v: { menu: string; usaha: string; waktu: string }) {
  return teks
    .replaceAll("{menu}", v.menu.trim() || "Menu Spesial")
    .replaceAll("{usaha}", v.usaha.trim() || "Kami")
    .replaceAll("{waktu}", v.waktu.trim());
}

function pilih(daftar: string[], i: number, waktu: string) {
  const boleh = waktu.trim() ? daftar : daftar.filter((t) => !t.includes("{waktu}"));
  return boleh[((i % boleh.length) + boleh.length) % boleh.length];
}

/** Tulisan siap pakai tanpa AI. `varian` berbeda menghasilkan kombinasi berbeda. */
export function tulisOtomatis(tujuan: TujuanK, v: { menu: string; usaha: string; waktu?: string }, varian = 0): Tulisan {
  const b = BANK[tujuan];
  const waktu = v.waktu ?? "";
  const nilai = { menu: v.menu, usaha: v.usaha, waktu };
  return {
    judul: isi(pilih(b.judul, varian, waktu), nilai),
    subjudul: isi(pilih(b.subjudul, varian, waktu), nilai),
    badge: isi(pilih(b.badge, varian, waktu), nilai),
    ajakan: isi(pilih(b.ajakan, varian, waktu), nilai),
  };
}

/** Ambil angka dari teks harga bebas: "Rp 15.000" -> 15000, "15rb" -> 15000, "15k" -> 15000. */
export function angkaHarga(teks: string): number | null {
  const t = teks.toLowerCase().replace(/\s/g, "");
  const m = t.match(/(\d+(?:[.,]\d+)*)(rb|ribu|k|jt|juta)?/);
  if (!m) return null;
  let s = m[1];
  const satuan = m[2];
  if (satuan) {
    s = s.replace(",", ".");
    const n = parseFloat(s);
    if (Number.isNaN(n)) return null;
    return Math.round(n * (satuan === "jt" || satuan === "juta" ? 1_000_000 : 1000));
  }
  const n = parseInt(s.replace(/[.,]/g, ""), 10);
  return Number.isNaN(n) ? null : n;
}

export const rupiah = (n: number) => n.toLocaleString("id-ID");

/** Pecah harga untuk tampilan besar: { depan: "Rp", angka: "15.000" }. Teks bukan angka dikembalikan apa adanya. */
export function hargaTampil(teks: string): { depan: string; angka: string } | null {
  if (!teks.trim()) return null;
  const n = angkaHarga(teks);
  if (n === null) return { depan: "", angka: teks.trim() };
  return { depan: "Rp", angka: rupiah(n) };
}

/** Persen hemat bila harga coret lebih mahal, dibulatkan ke bawah. */
export function persenHemat(coret: string, harga: string): number | null {
  const a = angkaHarga(coret), b = angkaHarga(harga);
  if (!a || !b || b >= a) return null;
  const p = Math.floor(((a - b) / a) * 100);
  return p >= 1 ? p : null;
}

/**
 * Pilih ukuran huruf terbesar agar teks muat dalam `maksBaris` baris selebar `lebar` px.
 * `rasio` = lebar rata-rata satu huruf dibanding ukuran huruf (tebal ≈ 0.56).
 */
export function ukuranMuat(teks: string, lebar: number, maks: number, min: number, maksBaris: number, rasio = 0.56): number {
  const kata = teks.trim().split(/\s+/).filter(Boolean);
  if (!kata.length) return maks;
  for (let s = maks; s > min; s -= 2) {
    const perBaris = Math.floor(lebar / (s * rasio));
    if (kata.some((k) => k.length > perBaris)) continue;
    let baris = 1, isiBaris = 0;
    for (const k of kata) {
      const tambah = isiBaris ? k.length + 1 : k.length;
      if (isiBaris + tambah > perBaris) { baris++; isiBaris = k.length; } else isiBaris += tambah;
    }
    if (baris <= maksBaris) return s;
  }
  return min;
}

const tagar = (t: string) => "#" + t.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");

/** Caption siap salin untuk IG/WA, dari isi desain. */
export function buatCaption(d: { tujuan: TujuanK; usaha: string; menu: string; harga: string; hargaCoret: string; waktu: string; subjudul: string; ajakan: string; wa: string }): string {
  const menu = d.menu.trim() || "menu spesial kami";
  const h = hargaTampil(d.harga);
  const hargaTeks = h ? `${h.depan}${h.angka}` : "";
  const coret = hargaTampil(d.hargaCoret);
  const pembuka: Record<TujuanK, string> = {
    andalan: `Lagi cari camilan yang bikin nagih? ${menu} jawabannya.`,
    promo: `PROMO! ${menu} lagi harga spesial nih.`,
    baru: `Menu baru sudah datang: ${menu}!`,
    po: `Open PO ${menu} sudah dibuka!`,
    paket: `Makan bareng makin hemat dengan paket ${menu}.`,
    buka: `${d.usaha.trim() || "Kami"} sudah buka hari ini!`,
  };
  const baris: string[] = [pembuka[d.tujuan]];
  if (d.subjudul.trim()) baris.push(d.subjudul.trim() + ".");
  baris.push("");
  if (hargaTeks) baris.push(coret && d.tujuan === "promo" ? `Harga: ${hargaTeks} (dari ${coret.depan}${coret.angka})` : `Harga: ${hargaTeks}`);
  if (d.waktu.trim()) baris.push(d.tujuan === "buka" ? `Jam buka: ${d.waktu.trim()}` : d.tujuan === "po" ? `PO ditutup: ${d.waktu.trim()}` : `Berlaku sampai: ${d.waktu.trim()}`);
  if (d.wa.trim()) baris.push(`Pesan via WA: ${d.wa.trim()}`);
  baris.push("");
  baris.push(`${(d.ajakan.trim() || "Pesan sekarang")}, jangan sampai kehabisan ya!`);
  baris.push("");
  const tags = [tagar(menu), d.usaha.trim() ? tagar(d.usaha) : "", "#kulinerlokal", "#jajananenak", "#umkmindonesia", d.tujuan === "po" ? "#openpo" : "#pesanantar"].filter((t) => t.length > 1);
  baris.push([...new Set(tags)].join(" "));
  return baris.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
