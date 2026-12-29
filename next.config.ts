import type { NextConfig } from "next";

const keamanan = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // CSP dasar: tidak membatasi skrip/gambar (agar tidak merusak fitur), tapi menutup
  // celah klasik: disematkan di situs lain, plugin, <base> palsu, dan form ke domain asing.
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

// Versi rilis (dipakai di URL katalog resep supaya cache browser selalu cocok dengan rilis)
const VERSI = (process.env.VERCEL_GIT_COMMIT_SHA ?? Date.now().toString(36)).slice(0, 12);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_VERSI: VERSI },
  async redirects() {
    // Dokumen lama diganti kelas training geprek. Tautan "Lanjutkan belajar" di HP pembeli bisa masih menunjuk ke sini.
    return [{ source: "/kelas/ayam-geprek/1I5sJKQInaWsfRLT5Le9vOxKWZwhNI_3P", destination: "/kelas/training-ayam-geprek", permanent: false }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: keamanan },
      // Foto resep jarang berubah: simpan di cache browser 1 hari (+7 hari sambil diperbarui di belakang)
      { source: "/resep/:file*.webp", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      // Gambar landing page di Scalev diambil dari sini
      { source: "/lp/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      // Katalog resep: alamatnya memuat versi rilis (?v=), jadi aman disimpan lama
      { source: "/data/katalog.json", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Service worker harus selalu dicek ulang agar pembaruan cepat sampai
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }, { key: "Service-Worker-Allowed", value: "/" }] },
    ];
  },
};

export default nextConfig;
