// Warna toko dipilih pemilik, jadi warna tulisan di atasnya dihitung supaya selalu terbaca (WCAG AA 4,5:1).
const TINTA = "#2B1A12";
const terang = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const kontras = (a: string, b: string) => {
  const [x, y] = [terang(a), terang(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
/** Putih bila cukup terbaca, kalau tidak pilih yang kontrasnya lebih tinggi (putih atau cokelat tua). */
export const teksDiAtas = (latar: string) => (kontras(latar, "#FFFFFF") >= 4.5 || kontras(latar, "#FFFFFF") >= kontras(latar, TINTA) ? "#FFFFFF" : TINTA);
/** Warna toko untuk tulisan di latar terang; diganti cokelat tua bila terlalu pucat. */
export const aksenTerbaca = (warna: string) => (kontras(warna, "#FFFFFF") >= 5.5 ? warna : TINTA);
