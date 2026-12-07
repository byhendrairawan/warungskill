/**
 * Logika Studio Promosi (tanpa React, mudah diuji):
 * tujuan promosi, bank kalimat siap pakai (tanpa AI), hitungan harga promo/paket,
 * caption + hashtag, tautan pesan WhatsApp, dan penyesuaian ukuran huruf.
 */

export type TujuanK = "andalan" | "promo" | "po" | "hariini" | "paket" | "testimoni" | "info";

export type Item = { nama: string; harga: number; foto: string | null; emoji: string };

export type Desain = {
  tujuan: TujuanK;
  usaha: string;
  wa: string;
  ig: string;
  lokasi: string;
  logo: string | null;
  judul: string;
  sub: string;
  badge: string;
  ajakan: string;
  /** Item pertama = menu utama. Untuk "menu hari ini" dan "paket" dipakai semua. */
  item: Item[];
  hargaNormal: number; // promo: harga sebelum diskon
  hargaPaket: number; // paket: harga paket
  poTutup: string; // yyyy-mm-dd
  poAmbil: string; // yyyy-mm-dd
  kuota: string;
  testimoni: string;
  pemberi: string;
  infoJenis: InfoJenis;
  infoTanggal: string; // yyyy-mm-dd
  jam: string;
  foto: AturFoto;
  qr: boolean;
};

export type InfoJenis = "buka" | "libur" | "jam" | "baru";
export type AturFoto = { zoom: number; x: number; y: number; cerah: boolean };
export const FOTO_AWAL: AturFoto = { zoom: 1, x: 50, y: 50, cerah: true };

export type Tujuan = { k: TujuanK; n: string; d: string; emoji: string; template: string[] };

/** Urutan template = rekomendasi terbaik dulu untuk tujuan itu. */
export const TUJUAN: Tujuan[] = [
  { k: "andalan", n: "Menu andalan", d: "Kenalkan menu jagoanmu", emoji: "⭐", template: ["sorot", "penuh", "polaroid", "klasik"] },
  { k: "promo", n: "Promo / diskon", d: "Harga coret, flash sale", emoji: "🏷️", template: ["coret", "sorot", "penuh"] },
  { k: "po", n: "Buka PO", d: "Tanggal tutup, ambil, kuota", emoji: "📅", template: ["po", "sorot", "penuh"] },
  { k: "hariini", n: "Menu hari ini", d: "Beberapa menu sekaligus", emoji: "📋", template: ["daftar", "kisi"] },
  { k: "paket", n: "Paket hemat", d: "Bundling, hampers, nasi kotak", emoji: "🎁", template: ["paket", "sorot", "daftar"] },
  { k: "testimoni", n: "Testimoni", d: "Ulasan pembeli jadi bukti", emoji: "💬", template: ["chat", "polaroid", "kutipan"] },
  { k: "info", n: "Info toko", d: "Buka, libur, jam, menu baru", emoji: "📣", template: ["pengumuman"] },
];

export const NAMA_TEMPLATE: Record<string, string> = {
  sorot: "Sorot",
  penuh: "Foto penuh",
  polaroid: "Polaroid",
  klasik: "Bingkai",
  coret: "Harga coret",
  po: "Open PO",
  daftar: "Daftar",
  kisi: "Kisi foto",
  paket: "Isi paket",
  chat: "Chat WA",
  kutipan: "Kutipan",
  pengumuman: "Pengumuman",
};

export const INFO_JENIS: { k: InfoJenis; n: string }[] = [
  { k: "buka", n: "Buka lagi" },
  { k: "libur", n: "Libur" },
  { k: "jam", n: "Jam buka" },
  { k: "baru", n: "Menu baru" },
];

type Kalimat = { judul: string; sub: string; badge: string; ajakan: string };

/** {menu} dan {usaha} diganti otomatis. Semua tanpa klaim berlebihan. */
const BANK: Record<TujuanK, Kalimat[]> = {
  andalan: [
    { judul: "{menu}", sub: "Dibuat fresh tiap hari, rasa rumahan", badge: "Favorit pelanggan", ajakan: "Pesan sekarang via WA" },
    { judul: "{menu} Juara", sub: "Sekali coba, pasti pengin nambah", badge: "Menu andalan", ajakan: "Yuk order hari ini" },
    { judul: "Lagi Pengin {menu}?", sub: "Hangat, enak, harga bersahabat", badge: "Fresh tiap hari", ajakan: "Chat kami sekarang" },
    { judul: "{menu} Bikin Nagih", sub: "Bahan pilihan, dimasak dengan sepenuh hati", badge: "Best seller", ajakan: "Pesan antar / ambil" },
  ],
  promo: [
    { judul: "Promo {menu}", sub: "Harga spesial, selama persediaan ada", badge: "Promo", ajakan: "Buruan order sebelum habis" },
    { judul: "Flash Sale!", sub: "{menu} lebih hemat hari ini saja", badge: "Hari ini saja", ajakan: "Chat sekarang, stok terbatas" },
    { judul: "Gajian? Jajan!", sub: "{menu} harga spesial akhir bulan", badge: "Promo gajian", ajakan: "Pesan via WA" },
    { judul: "Beli Lebih, Hemat Lebih", sub: "Promo {menu} untuk pesanan hari ini", badge: "Diskon", ajakan: "Order sekarang" },
  ],
  po: [
    { judul: "Open PO {menu}", sub: "Dibuat sesuai pesanan, dijamin fresh", badge: "Open PO", ajakan: "Isi pesanan lewat WA" },
    { judul: "PO {menu} Dibuka!", sub: "Kuota terbatas, siapa cepat dia dapat", badge: "Kuota terbatas", ajakan: "Amankan pesananmu" },
    { judul: "Pre-Order Minggu Ini", sub: "{menu} dimasak di hari pengambilan", badge: "Open PO", ajakan: "Chat untuk ikut PO" },
  ],
  hariini: [
    { judul: "Menu Hari Ini", sub: "Dimasak pagi ini, siap diantar", badge: "Ready", ajakan: "Pesan via WA" },
    { judul: "Ready Hari Ini!", sub: "Pilih favoritmu sebelum habis", badge: "Fresh", ajakan: "Chat untuk pesan" },
    { judul: "Daftar Menu {usaha}", sub: "Enak, rumahan, harga bersahabat", badge: "Menu", ajakan: "Order sekarang" },
  ],
  paket: [
    { judul: "Paket Hemat", sub: "Lebih lengkap, lebih untung", badge: "Hemat", ajakan: "Pesan paketnya via WA" },
    { judul: "Paket Kenyang", sub: "Cocok buat makan bareng keluarga", badge: "Paket", ajakan: "Order sekarang" },
    { judul: "Nasi Kotak & Snack Box", sub: "Untuk arisan, pengajian, acara kantor", badge: "Terima pesanan", ajakan: "Tanya paket via WA" },
    { judul: "Hampers Spesial", sub: "Hadiah enak untuk orang tersayang", badge: "Hampers", ajakan: "Pesan sebelum kehabisan" },
  ],
  testimoni: [
    { judul: "Kata Mereka", sub: "Terima kasih sudah percaya sama kami", badge: "Testimoni", ajakan: "Giliran kamu coba" },
    { judul: "Pelanggan Puas", sub: "Ulasan asli dari pembeli kami", badge: "Review", ajakan: "Pesan via WA" },
    { judul: "Bikin Ketagihan", sub: "Bukan kata kami, kata pelanggan", badge: "Testimoni", ajakan: "Coba sendiri yuk" },
  ],
  info: [
    { judul: "Kami Buka Lagi!", sub: "Terima kasih sudah menunggu", badge: "Info", ajakan: "Yuk pesan lagi" },
    { judul: "Libur Sebentar", sub: "Sampai jumpa lagi, terima kasih!", badge: "Info", ajakan: "Pesan untuk setelah libur" },
    { judul: "Jam Buka", sub: "Pesan di jam ini supaya cepat dilayani", badge: "Info", ajakan: "Chat kami" },
    { judul: "Menu Baru!", sub: "Ada yang baru, wajib dicoba", badge: "Baru", ajakan: "Pesan sekarang" },
  ],
};

const isi = (s: string, menu: string, usaha: string) =>
  s.replace(/\{menu\}/g, menu || "Menu Kami").replace(/\{usaha\}/g, usaha || "Kami").replace(/\s+/g, " ").trim();

export const jumlahKalimat = (t: TujuanK) => BANK[t].length;

/** Ambil kalimat ke-n (berputar) untuk tujuan tertentu. Info toko memilih sesuai jenis info. */
export function kalimat(t: TujuanK, n: number, menu: string, usaha: string, info?: InfoJenis): Kalimat {
  const daftar = BANK[t];
  let k = daftar[((n % daftar.length) + daftar.length) % daftar.length];
  if (t === "info" && info && n === 0) k = daftar[INFO_JENIS.findIndex((x) => x.k === info)] ?? k;
  return { judul: isi(k.judul, menu, usaha), sub: isi(k.sub, menu, usaha), badge: isi(k.badge, menu, usaha), ajakan: isi(k.ajakan, menu, usaha) };
}

export const rupiah = (n: number) => "Rp" + Math.round(Math.max(0, n || 0)).toLocaleString("id-ID");

/** "Rp 12.500" / "12500" / "12,5rb" → 12500 */
export function angkaRupiah(s: string): number {
  const t = s.toLowerCase().replace(/\s/g, "");
  const rb = /(rb|ribu|k)$/.test(t);
  const n = Number(t.replace(/(rb|ribu|k)$/, "").replace(/^rp/, "").replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(n)) return 0;
  return Math.round(rb ? n * 1000 : n);
}

/** Persen diskon dibulatkan ke bawah (jangan melebih-lebihkan). 0 bila tidak ada diskon. */
export function persenDiskon(normal: number, promo: number): number {
  if (!(normal > 0) || !(promo >= 0) || promo >= normal) return 0;
  return Math.floor(((normal - promo) / normal) * 100);
}

/** Total harga satuan item, dan selisihnya dengan harga paket. */
export function hitungPaket(item: Item[], hargaPaket: number) {
  const total = item.reduce((s, i) => s + (i.harga > 0 ? i.harga : 0), 0);
  const hemat = hargaPaket > 0 && total > hargaPaket ? total - hargaPaket : 0;
  return { total, hemat };
}

/** Nomor WA ke format internasional 62…; kosong bila tidak valid. */
export function nomorWA(wa: string): string {
  let d = (wa || "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d.length >= 9 && d.length <= 15 ? d : "";
}

/** Nomor WA yang enak dibaca: 0812-3456-7890 */
export function tampilWA(wa: string): string {
  const d = nomorWA(wa);
  if (!d) return wa;
  const lokal = "0" + d.slice(2);
  return lokal.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
}

export function linkWA(wa: string, pesan: string): string {
  const d = nomorWA(wa);
  if (!d) return "";
  return `https://wa.me/${d}${pesan ? `?text=${encodeURIComponent(pesan)}` : ""}`;
}

/** Pesan pembuka yang otomatis terisi saat pembeli memindai QR. */
export function pesanPesan(d: Pick<Desain, "tujuan" | "item" | "usaha">): string {
  const m = d.item[0]?.nama;
  if (d.tujuan === "po") return `Halo ${d.usaha || "kak"}, saya mau ikut PO ${m || ""}`.trim();
  if (d.tujuan === "paket") return `Halo ${d.usaha || "kak"}, saya mau pesan paketnya`;
  if (d.tujuan === "hariini" || d.tujuan === "info") return `Halo ${d.usaha || "kak"}, saya mau pesan`;
  return `Halo ${d.usaha || "kak"}, saya mau pesan ${m || ""}`.trim();
}

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "2026-12-12" → "Sabtu, 12 Des". String kosong bila tanggal tidak valid. */
export function tanggalPendek(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return "";
  const t = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (t.getMonth() !== Number(m[2]) - 1) return "";
  return `${HARI[t.getDay()]}, ${t.getDate()} ${BULAN[t.getMonth()]}`;
}

/** Tanggal lokal + n hari, format yyyy-mm-dd */
export function tanggalNanti(n: number, dari = new Date()): string {
  const t = new Date(dari.getFullYear(), dari.getMonth(), dari.getDate() + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

/**
 * Perkecil huruf bila teks panjang supaya tidak meluber.
 * `muat` = jumlah huruf yang masih pas di ukuran dasar; di atas itu ukuran turun proporsional (min 55%).
 */
export function ukuranMuat(teks: string, dasar: number, muat: number): number {
  const n = [...(teks || "")].length;
  if (n <= muat) return dasar;
  return Math.round(dasar * Math.max(0.55, Math.sqrt(muat / n)));
}

const tag = (s: string) =>
  "#" +
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .split(" ")
    .filter(Boolean)
    .map((w, i) => (i ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase()))
    .join("");

/** Caption siap salin untuk IG/WA/TikTok, mengikuti isi desain. */
export function buatCaption(d: Desain): string {
  const m = d.item[0];
  const baris: string[] = [];
  const pesan = d.wa ? `📲 Pesan: wa.me/${nomorWA(d.wa) || d.wa}` : "📲 Pesan lewat DM ya";
  const daftar = d.item.filter((i) => i.nama).map((i) => `• ${i.nama}${i.harga ? ` ${rupiah(i.harga)}` : ""}`);
  switch (d.tujuan) {
    case "promo": {
      const p = persenDiskon(d.hargaNormal, m?.harga ?? 0);
      baris.push(`🔥 ${d.judul || "PROMO"}${p ? ` HEMAT ${p}%` : ""} 🔥`, "");
      if (m) baris.push(`${m.nama}${d.hargaNormal > (m.harga || 0) ? ` dari ~${rupiah(d.hargaNormal)}~ jadi` : ""} ${rupiah(m.harga)} aja!`);
      baris.push(d.sub || "Selama persediaan masih ada.");
      break;
    }
    case "po": {
      baris.push(`📢 ${d.judul || "OPEN PO"}`, "");
      if (m) baris.push(`${m.nama}${m.harga ? ` ${rupiah(m.harga)}` : ""}`);
      if (tanggalPendek(d.poTutup)) baris.push(`🗓️ PO ditutup: ${tanggalPendek(d.poTutup)}`);
      if (tanggalPendek(d.poAmbil)) baris.push(`🛵 Diambil/diantar: ${tanggalPendek(d.poAmbil)}`);
      if (d.kuota) baris.push(`⏳ ${d.kuota}`);
      baris.push("", "Cara ikut PO: chat WA → sebut menu & jumlah → transfer DP → tunggu tanggal ambil 😊");
      break;
    }
    case "hariini":
      baris.push(`🍽️ ${d.judul || "Menu hari ini"}`, "", ...daftar, "", d.sub);
      break;
    case "paket": {
      const { total, hemat } = hitungPaket(d.item, d.hargaPaket);
      baris.push(`🎁 ${d.judul || "Paket hemat"}`, "", "Isi paket:", ...d.item.filter((i) => i.nama).map((i) => `✅ ${i.nama}`), "");
      if (d.hargaPaket) baris.push(`Cukup ${rupiah(d.hargaPaket)}${hemat ? ` (hemat ${rupiah(hemat)} dari ${rupiah(total)})` : ""}`);
      baris.push(d.sub);
      break;
    }
    case "testimoni":
      baris.push(`💬 ${d.judul || "Kata pelanggan"}`, "", `"${d.testimoni || "…"}"`, `— ${d.pemberi || "Pelanggan"}`, "", `Makasih banyak ya 🙏 ${m ? `Yang belum coba ${m.nama}, yuk!` : ""}`.trim());
      break;
    case "info": {
      baris.push(`📣 ${d.judul}`, "", d.sub);
      if (tanggalPendek(d.infoTanggal)) baris.push(`🗓️ ${tanggalPendek(d.infoTanggal)}`);
      if (d.jam) baris.push(`🕘 ${d.jam}`);
      break;
    }
    default:
      baris.push(`✨ ${d.judul || m?.nama || "Menu andalan"} ✨`, "", d.sub);
      if (m?.harga) baris.push(`Cuma ${rupiah(m.harga)}!`);
  }
  baris.push("", pesan);
  if (d.lokasi) baris.push(`📍 ${d.lokasi}`);
  const kota = d.lokasi.split(",").pop()?.trim() ?? "";
  const tags = [
    m?.nama ? tag(m.nama) : "",
    d.usaha ? tag(d.usaha) : "",
    kota ? tag("kuliner " + kota) : "#kulinerIndonesia",
    d.tujuan === "po" ? "#openPO" : d.tujuan === "promo" ? "#promoMakanan" : d.tujuan === "paket" ? "#nasiKotak" : "#jajananRumahan",
    "#makananRumahan",
    "#umkmKuliner",
  ].filter((x, i, a) => x.length > 2 && a.indexOf(x) === i);
  baris.push("", tags.join(" "));
  return baris
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Cek cepat sebelum diunduh: hal yang sering terlupa di desain promosi UMKM. */
export function cekDesain(d: Desain): string[] {
  const s: string[] = [];
  const m = d.item[0];
  if (!nomorWA(d.wa) && !d.ig) s.push("Belum ada nomor WA atau IG, pembeli tidak tahu cara pesan.");
  if (["andalan", "promo", "po"].includes(d.tujuan) && !(m?.harga > 0)) s.push("Harga belum diisi. Postingan dengan harga lebih cepat dibalas.");
  if (d.tujuan === "promo" && !persenDiskon(d.hargaNormal, m?.harga ?? 0)) s.push("Harga normal harus lebih tinggi dari harga promo supaya coretannya muncul.");
  if (d.tujuan === "po" && !tanggalPendek(d.poTutup)) s.push("Isi tanggal PO ditutup supaya pembeli segera pesan.");
  if (d.tujuan === "paket" && d.item.filter((i) => i.nama).length < 2) s.push("Pilih minimal 2 isi paket.");
  if (d.tujuan === "testimoni" && !d.testimoni.trim()) s.push("Tempel ulasan asli dari chat pembeli (minta izin dulu ya).");
  if (["andalan", "promo", "po", "paket"].includes(d.tujuan) && !m?.foto) s.push("Pakai foto asli makananmu. Foto membuat postingan jauh lebih menarik.");
  if ((d.judul || "").length > 34) s.push("Judul agak panjang. Judul pendek (≤ 4 kata) lebih mudah dibaca sekilas.");
  return s;
}
