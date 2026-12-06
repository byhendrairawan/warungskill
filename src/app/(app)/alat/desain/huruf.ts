import localFont from "next/font/local";

// Huruf khusus desain promosi, hanya dimuat di halaman ini (tidak membebani halaman lain).
// Keduanya berlisensi SIL Open Font License, boleh dipakai di app komersial.
export const bricolage = localFont({ src: "../../../../fonts/bricolage-grotesque-latin-wght-normal.woff2", variable: "--font-bricolage", weight: "200 800", display: "swap" });
export const caveat = localFont({ src: "../../../../fonts/caveat-latin-wght-normal.woff2", variable: "--font-caveat", weight: "400 700", display: "swap" });
