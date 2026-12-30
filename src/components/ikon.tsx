import { createLucideIcon } from "lucide-react";
/**
 * Ikon khas WarungSkill. DIBUAT OTOMATIS dari docs/ikon/icons.json oleh scripts/ikon-khas.mjs: jangan diubah di sini.
 * Garis 2 di grid 24 supaya sepadan dengan Lucide, ditambah satu bidang kunyit (.ikon-isi di globals.css).
 * Warna bidang bisa diganti dari induknya lewat --ikon-isi.
 */
/** Warung dengan tenda bergelombang */
export const IkonWarung = createLucideIcon("ikon-warung", [
  ["path", { d: "M5.5 4.5h15l1.5 5.5h-18z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M5 3.5h14L21 9H3z", key: "1" }],
  ["path", { d: "M3 9a3 3 0 0 0 6 0a3 3 0 0 0 6 0a3 3 0 0 0 6 0", key: "2" }],
  ["path", { d: "M5 15v6h14v-6", key: "3" }],
]);
/** Buku resep dengan mangkuk di sampulnya */
export const IkonBukuResep = createLucideIcon("ikon-buku-resep", [
  ["path", { d: "M8.5 17h11.5v5h-11.5a2.5 2.5 0 0 1 0-5z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M5 18.5v-13A2.5 2.5 0 0 1 7.5 3H19v18H7.5a2.5 2.5 0 0 1 0-5H19", key: "1" }],
  ["path", { d: "M9 8h6a3 3 0 0 1-6 0z", key: "2" }],
]);
/** Kalkulator dan koin modal */
export const IkonHitungHpp = createLucideIcon("ikon-hitung-hpp", [
  ["circle", { cx: "17.5", cy: "17.5", r: "4.25", className: "ikon-isi", key: "0" }],
  ["path", { d: "M9.5 21h-3A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3h8A2.5 2.5 0 0 1 17 5.5V9", key: "1" }],
  ["path", { d: "M8 7.5h5", key: "2" }],
  ["circle", { cx: "8.5", cy: "12", r: "1.2", className: "ikon-titik", key: "3" }],
  ["circle", { cx: "8.5", cy: "16", r: "1.2", className: "ikon-titik", key: "4" }],
  ["circle", { cx: "16.5", cy: "16.5", r: "4.25", key: "5" }],
  ["path", { d: "M16.5 15.7v1.6", key: "6" }],
]);
/** Mesin kasir dengan laci */
export const IkonKasir = createLucideIcon("ikon-kasir", [
  ["path", { d: "M4 16.5h18v3.5a1.5 1.5 0 0 1-1.5 1.5h-15a1.5 1.5 0 0 1-1.5-1.5z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M5 9.5h14l2 6V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3.5z", key: "1" }],
  ["path", { d: "M3 15.5h18", key: "2" }],
  ["path", { d: "M11.5 3h7v3.5h-7z", key: "3" }],
  ["path", { d: "M15 6.5v3", key: "4" }],
  ["circle", { cx: "8", cy: "12.5", r: "1.2", className: "ikon-titik", key: "5" }],
  ["circle", { cx: "12", cy: "12.5", r: "1.2", className: "ikon-titik", key: "6" }],
  ["circle", { cx: "16", cy: "12.5", r: "1.2", className: "ikon-titik", key: "7" }],
]);
/** Cobek dan ulekan */
export const IkonCobek = createLucideIcon("ikon-cobek", [
  ["path", { d: "M4.5 12.5h17a8.5 7 0 0 1-17 0z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M3 11.5h18c0 4-3 6.5-6.5 6.5h-5C6 18 3 15.5 3 11.5z", key: "1" }],
  ["path", { d: "M8 21h8", key: "2" }],
  ["path", { d: "M10.2 11.5l4.3-7.4a1.9 1.9 0 0 1 3.3 1.9l-3.2 5.5", key: "3" }],
]);
/** Nota pesanan di papan jepit */
export const IkonNotaPesanan = createLucideIcon("ikon-nota-pesanan", [
  ["path", { d: "M6 14h14v5.5a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2z", className: "ikon-isi", key: "0" }],
  ["rect", { x: "5", y: "4.5", width: "14", height: "16.5", rx: "2.5", key: "1" }],
  ["path", { d: "M9 3h6v3.5H9z", key: "2" }],
  ["path", { d: "M8.5 12.5l1.5 1.5 3-3.2", key: "3" }],
  ["path", { d: "M9 17.5h6", key: "4" }],
]);
/** Toples bahan yang isinya tinggal sebagian */
export const IkonToples = createLucideIcon("ikon-toples", [
  ["path", { d: "M6 14.5h14v5a2.5 2.5 0 0 1-2.5 2.5h-9a2.5 2.5 0 0 1-2.5-2.5z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M6.5 3h11v3.5h-11z", key: "1" }],
  ["path", { d: "M7 6.5L5 9.5v9A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5v-9l-2-3", key: "2" }],
  ["path", { d: "M5 13.5h14", key: "3" }],
]);
/** Dua pelanggan */
export const IkonLangganan = createLucideIcon("ikon-langganan", [
  ["path", { d: "M4 21.5a6 6 0 0 1 12 0z", className: "ikon-isi", key: "0" }],
  ["circle", { cx: "9", cy: "7.5", r: "3.75", key: "1" }],
  ["path", { d: "M3 20.5a6 6 0 0 1 12 0z", key: "2" }],
  ["path", { d: "M15.5 4a3.75 3.75 0 0 1 0 7", key: "3" }],
  ["path", { d: "M17.5 14.8a6 6 0 0 1 3.5 5.7", key: "4" }],
]);
/** Buku utang bergaris dengan pensil */
export const IkonBukuKasbon = createLucideIcon("ikon-buku-kasbon", [
  ["path", { d: "M8 4h9v5.5h-9z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M12 21H8.5A2.5 2.5 0 0 1 6 18.5v-13A2.5 2.5 0 0 1 8.5 3H18v7", key: "1" }],
  ["path", { d: "M3.5 8H8", key: "2" }],
  ["path", { d: "M3.5 12.5H8", key: "3" }],
  ["path", { d: "M3.5 17H8", key: "4" }],
  ["path", { d: "M12 8h2.5", key: "5" }],
  ["path", { d: "M14 21v-2.8l4.8-4.8 2.2 2.2-4.7 4.7z", key: "6" }],
]);
/** Struk bergerigi */
export const IkonStruk = createLucideIcon("ikon-struk", [
  ["path", { d: "M6 12h14v7.5l-2.33 1.7-2.33-1.7-2.34 1.7-2.33-1.7-2.33 1.7-2.34-1.7z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M5 3h14v18l-2.33-2-2.33 2L12 19l-2.33 2-2.33-2L5 21z", key: "1" }],
  ["path", { d: "M9 7.5h6", key: "2" }],
  ["path", { d: "M9 12h2.5", key: "3" }],
  ["path", { d: "M14.8 12h.2", key: "4" }],
]);
/** Dompet dengan uang keluar */
export const IkonDompetKeluar = createLucideIcon("ikon-dompet-keluar", [
  ["path", { d: "M4 12h16v7.5a2 2 0 0 1-2 2h-12a2 2 0 0 1-2-2z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M19 11.5V19a2 2 0 0 1-2 2H5.5A2.5 2.5 0 0 1 3 18.5V8.5A2.5 2.5 0 0 1 5.5 6H11", key: "1" }],
  ["path", { d: "M3 11h16", key: "2" }],
  ["circle", { cx: "14.8", cy: "16", r: "1.2", className: "ikon-titik", key: "3" }],
  ["path", { d: "M15 8l5.5-5", key: "4" }],
  ["path", { d: "M16 3h4.5v4.5", key: "5" }],
]);
/** Papan menu gantung */
export const IkonPapanMenu = createLucideIcon("ikon-papan-menu", [
  ["rect", { x: "5", y: "9.5", width: "15.8", height: "12", rx: "2.5", className: "ikon-isi", key: "0" }],
  ["rect", { x: "4", y: "8.5", width: "16", height: "12.5", rx: "2.5", key: "1" }],
  ["path", { d: "M7 8.5L12 3l5 5.5", key: "2" }],
  ["path", { d: "M8 13h5", key: "3" }],
  ["path", { d: "M8 17h3", key: "4" }],
  ["path", { d: "M16 13h.2", key: "5" }],
  ["path", { d: "M16 17h.2", key: "6" }],
]);
/** Tumpeng dengan bendera di puncak */
export const IkonTumpeng = createLucideIcon("ikon-tumpeng", [
  ["path", { d: "M10 14h6l3 6h-12z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M12 8.5L6 19h12z", key: "1" }],
  ["path", { d: "M3 19.5h18", key: "2" }],
  ["path", { d: "M12 8.5V3l4.5 1.8L12 6.5", key: "3" }],
  ["path", { d: "M9.2 13.8c1.8 1.2 3.8 1.2 5.6 0", key: "4" }],
]);
/** Piring saji dengan bintang */
export const IkonAndalan = createLucideIcon("ikon-andalan", [
  ["path", { d: "M5 17a8 8 0 0 1 16 0z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M4 16a8 8 0 0 1 16 0z", key: "1" }],
  ["path", { d: "M3 20h18", key: "2" }],
  ["path", { d: "M12 8V6", key: "3" }],
  ["circle", { cx: "12", cy: "4.2", r: "1.2", className: "ikon-titik", key: "4" }],
  ["path", { d: "M8.5 13.5a4 4 0 0 1 2-2", key: "5" }],
]);
/** Grafik batang yang naik */
export const IkonLaporan = createLucideIcon("ikon-laporan", [
  ["rect", { x: "16.5", y: "5", width: "5", height: "16.5", rx: "1", className: "ikon-isi", key: "0" }],
  ["rect", { x: "3.5", y: "13", width: "4.5", height: "8", rx: "1", key: "1" }],
  ["rect", { x: "9.75", y: "8.5", width: "4.5", height: "12.5", rx: "1", key: "2" }],
  ["rect", { x: "16", y: "3.5", width: "4.5", height: "17.5", rx: "1", key: "3" }],
]);
/** Ponsel dengan tenda warung */
export const IkonTokoPonsel = createLucideIcon("ikon-toko-ponsel", [
  ["path", { d: "M5.5 7h15v3.5h-15z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M6.5 13v5.5A2.5 2.5 0 0 0 9 21h6a2.5 2.5 0 0 0 2.5-2.5V13", key: "1" }],
  ["path", { d: "M6.5 5.5A2.5 2.5 0 0 1 9 3h6a2.5 2.5 0 0 1 2.5 2.5", key: "2" }],
  ["path", { d: "M4 6.5h16v3a2.67 2.67 0 0 1-5.33 0 2.67 2.67 0 0 1-5.34 0 2.67 2.67 0 0 1-5.33 0z", key: "3" }],
  ["path", { d: "M11 17.5h2", key: "4" }],
]);
/** Poster promo dengan lingkaran harga */
export const IkonPoster = createLucideIcon("ikon-poster", [
  ["circle", { cx: "13", cy: "10.5", r: "3.5", className: "ikon-isi", key: "0" }],
  ["rect", { x: "4.5", y: "3", width: "15", height: "18", rx: "2.5", key: "1" }],
  ["circle", { cx: "12", cy: "9.5", r: "3", key: "2" }],
  ["path", { d: "M8.5 17h7", key: "3" }],
]);
/** Pengeras suara pasar */
export const IkonToa = createLucideIcon("ikon-toa", [
  ["path", { d: "M9 9l9-4.5v14l-9-4z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M8 8l9-4.5v14L8 13.5H5.5A2.5 2.5 0 0 1 3 11v-.5A2.5 2.5 0 0 1 5.5 8z", key: "1" }],
  ["path", { d: "M7.5 13.5l1.5 7h3l-1-5.7", key: "2" }],
  ["path", { d: "M20.5 9v3.5", key: "3" }],
]);
/** Kalender sobek */
export const IkonKalenderSobek = createLucideIcon("ikon-kalender-sobek", [
  ["path", { d: "M5 5.5h16v5h-16z", className: "ikon-isi", key: "0" }],
  ["rect", { x: "4", y: "4.5", width: "16", height: "16.5", rx: "2.5", key: "1" }],
  ["path", { d: "M4 9.5h16", key: "2" }],
  ["path", { d: "M8.5 3v3.5", key: "3" }],
  ["path", { d: "M15.5 3v3.5", key: "4" }],
  ["path", { d: "M9 15.2l2 2 4-4", key: "5" }],
]);
/** Papan nama yang sedang ditulis */
export const IkonPapanNama = createLucideIcon("ikon-papan-nama", [
  ["path", { d: "M4 6h14v7h-14z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M11 13.5H5.5A2.5 2.5 0 0 1 3 11V6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5V8", key: "1" }],
  ["path", { d: "M7 8.7h6", key: "2" }],
  ["path", { d: "M7 13.5V21", key: "3" }],
  ["path", { d: "M12.5 20.5v-3l6-6 2.5 2.5-6 6z", key: "4" }],
]);
/** Motor dengan boks antar */
export const IkonOjol = createLucideIcon("ikon-ojol", [
  ["rect", { x: "4", y: "4.5", width: "7.3", height: "6.3", rx: "1.5", className: "ikon-isi", key: "0" }],
  ["rect", { x: "3", y: "3.5", width: "7.5", height: "6.5", rx: "1.5", key: "1" }],
  ["path", { d: "M3.5 13.5H11v5h4.5", key: "2" }],
  ["path", { d: "M13.5 5H16l1.9 11", key: "3" }],
  ["circle", { cx: "6.5", cy: "18.5", r: "2.5", key: "4" }],
  ["circle", { cx: "18", cy: "18.5", r: "2.5", key: "5" }],
]);
/** Label harga bertali */
export const IkonLabelHarga = createLucideIcon("ikon-label-harga", [
  ["path", { d: "M10 8h9.5a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-9.5l-5.5-5.7z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M9 7h9.5A2.5 2.5 0 0 1 21 9.5v7a2.5 2.5 0 0 1-2.5 2.5H9l-6-6z", key: "1" }],
  ["circle", { cx: "9.3", cy: "13", r: "1.2", className: "ikon-titik", key: "2" }],
  ["path", { d: "M9.3 13C8 8 10 4.5 14 3", key: "3" }],
  ["path", { d: "M14 13h3.5", key: "4" }],
]);
/** Bohlam warung yang menggantung */
export const IkonIde = createLucideIcon("ikon-ide", [
  ["path", { d: "M7 13a6 6 0 0 1 12 0c0 2.5-2 3.5-2.5 5.5h-7c-.5-2-2.5-3-2.5-5.5z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M12 3v3", key: "1" }],
  ["path", { d: "M8.5 17.5C8 15.5 6 14.5 6 12a6 6 0 0 1 12 0c0 2.5-2 3.5-2.5 5.5z", key: "2" }],
  ["path", { d: "M10 21h4", key: "3" }],
  ["path", { d: "M3 5.5l1 .7", key: "4" }],
  ["path", { d: "M21 5.5l-1 .7", key: "5" }],
]);
/** Keranjang anyaman pasar */
export const IkonKeranjangPasar = createLucideIcon("ikon-keranjang-pasar", [
  ["path", { d: "M5 11.5h16l-1.3 6h-13.4z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M3 10.5h18L19 21H5z", key: "1" }],
  ["path", { d: "M7 10.5a5 5 0 0 1 10 0", key: "2" }],
  ["path", { d: "M9.5 14.5v2.5", key: "3" }],
  ["path", { d: "M14.5 14.5v2.5", key: "4" }],
]);
/** Kulkas dua pintu */
export const IkonKulkas = createLucideIcon("ikon-kulkas", [
  ["path", { d: "M6.5 11h13v8.5a2.5 2.5 0 0 1-2.5 2.5h-8a2.5 2.5 0 0 1-2.5-2.5z", className: "ikon-isi", key: "0" }],
  ["rect", { x: "5.5", y: "3", width: "13", height: "18", rx: "2.5", key: "1" }],
  ["path", { d: "M5.5 10h13", key: "2" }],
  ["path", { d: "M9.5 6v1", key: "3" }],
  ["path", { d: "M9.5 13.5v3", key: "4" }],
]);
/** Kemasan berdiri dengan label */
export const IkonLabelKemasan = createLucideIcon("ikon-label-kemasan", [
  ["rect", { x: "9.5", y: "11.5", width: "7", height: "7", rx: "1", className: "ikon-isi", key: "0" }],
  ["path", { d: "M6.5 3h11v3.5l1.4 12.3a2 2 0 0 1-2 2.2H7.1a2 2 0 0 1-2-2.2L6.5 6.5z", key: "1" }],
  ["path", { d: "M6.5 6.5h11", key: "2" }],
  ["rect", { x: "9", y: "11", width: "6", height: "6", rx: "1", key: "3" }],
]);
/** Tusukan bakso */
export const IkonJajanan = createLucideIcon("ikon-jajanan", [
  ["circle", { cx: "9.1", cy: "16.9", r: "2.5", className: "ikon-isi", key: "0" }],
  ["circle", { cx: "13", cy: "13", r: "2.5", className: "ikon-isi", key: "1" }],
  ["circle", { cx: "16.9", cy: "9.1", r: "2.5", className: "ikon-isi", key: "2" }],
  ["path", { d: "M3 21l3.1-3.1", key: "3" }],
  ["circle", { cx: "8.1", cy: "15.9", r: "2.75", key: "4" }],
  ["circle", { cx: "12", cy: "12", r: "2.75", key: "5" }],
  ["circle", { cx: "15.9", cy: "8.1", r: "2.75", key: "6" }],
  ["path", { d: "M17.9 6.1L21 3", key: "7" }],
]);
/** Surat izin berstempel */
export const IkonIzin = createLucideIcon("ikon-izin", [
  ["circle", { cx: "17", cy: "16.5", r: "3.5", className: "ikon-isi", key: "0" }],
  ["path", { d: "M9.5 21h-3A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5V9", key: "1" }],
  ["path", { d: "M8 7.5h7", key: "2" }],
  ["path", { d: "M8 12h2", key: "3" }],
  ["circle", { cx: "16", cy: "14.5", r: "3.5", key: "4" }],
  ["path", { d: "M14 17.5V21l2-1.2 2 1.2v-3.5", key: "5" }],
]);
/** Piring dengan tanda centang */
export const IkonCekHalal = createLucideIcon("ikon-cek-halal", [
  ["circle", { cx: "13", cy: "13", r: "6", className: "ikon-isi", key: "0" }],
  ["circle", { cx: "12", cy: "12", r: "9", key: "1" }],
  ["path", { d: "M8.3 12.2l2.6 2.6 4.8-5.2", key: "2" }],
]);
/** Dua gelembung percakapan */
export const IkonMentor = createLucideIcon("ikon-mentor", [
  ["rect", { x: "4", y: "4.5", width: "12.8", height: "9.3", rx: "2.3", className: "ikon-isi", key: "0" }],
  ["path", { d: "M5.5 3.5h8A2.5 2.5 0 0 1 16 6v4.5a2.5 2.5 0 0 1-2.5 2.5H8l-3.5 3V13A2 2 0 0 1 3 11V6a2.5 2.5 0 0 1 2.5-2.5z", key: "1" }],
  ["path", { d: "M19 9.5a2 2 0 0 1 2 2V16a2.5 2.5 0 0 1-1.5 2.3V21l-3.5-2.5h-4", key: "2" }],
  ["path", { d: "M7.5 8.3h4", key: "3" }],
]);
/** Topi koki */
export const IkonTopiKoki = createLucideIcon("ikon-topi-koki", [
  ["path", { d: "M8 17h10v4.5h-10z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M7 21v-7.5a3.6 3.6 0 0 1-.6-6.6A6 6.1 0 0 1 17.6 6.9a3.6 3.6 0 0 1-.6 6.6V21z", key: "1" }],
  ["path", { d: "M7 16.5h10", key: "2" }],
]);
/** Papan tulis dengan tombol putar */
export const IkonKelas = createLucideIcon("ikon-kelas", [
  ["rect", { x: "4", y: "5", width: "17.8", height: "11.8", rx: "2.5", className: "ikon-isi", key: "0" }],
  ["rect", { x: "3", y: "4", width: "18", height: "12", rx: "2.5", key: "1" }],
  ["path", { d: "M10.5 8v4l3.5-2z", key: "2" }],
  ["path", { d: "M8 21l2-5", key: "3" }],
  ["path", { d: "M16 21l-2-5", key: "4" }],
]);
/** Layar video tegak */
export const IkonVideo = createLucideIcon("ikon-video", [
  ["path", { d: "M7 14h12v5.5a2.5 2.5 0 0 1-2.5 2.5h-7a2.5 2.5 0 0 1-2.5-2.5z", className: "ikon-isi", key: "0" }],
  ["rect", { x: "5.5", y: "3", width: "13", height: "18", rx: "2.5", key: "1" }],
  ["path", { d: "M10.5 8.5v6l4.5-3z", key: "2" }],
]);
/** Papan penunjuk jalan bertingkat */
export const IkonJalur = createLucideIcon("ikon-jalur", [
  ["path", { d: "M8 5h11l3 3-3 3H8z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M7 4h11l3 3-3 3H7z", key: "1" }],
  ["path", { d: "M17 13H6l-3 2.5 3 2.5h11z", key: "2" }],
  ["path", { d: "M12 3v1", key: "3" }],
  ["path", { d: "M12 18v3", key: "4" }],
]);
/** Papan jepit berisi hitungan yang dicentang */
export const IkonRencana = createLucideIcon("ikon-rencana", [
  ["path", { d: "M6 6h14v16H6z", className: "ikon-isi", key: "0" }],
  ["path", { d: "M9 4H6.5A1.5 1.5 0 0 0 5 5.5v14A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-14A1.5 1.5 0 0 0 17.5 4H15", key: "1" }],
  ["path", { d: "M9 3h6v3H9z", key: "2" }],
  ["path", { d: "M8.5 13.5l2.5 2.5 4.5-5", key: "3" }],
]);
/** Piring makan di bawah kaca pembesar */
export const IkonStudiKasus = createLucideIcon("ikon-studi-kasus", [
  ["circle", { cx: "11.5", cy: "11.5", r: "7", className: "ikon-isi", key: "0" }],
  ["circle", { cx: "10.5", cy: "10.5", r: "7.5", key: "1" }],
  ["path", { d: "M16 16l5 5", key: "2" }],
  ["path", { d: "M7.5 12.5l2-2 1.5 1.5 2.5-3.5", key: "3" }],
]);
