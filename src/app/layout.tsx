import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Daring } from "@/components/Daring";
import { PantauGalat } from "@/components/PantauGalat";
import { LS_LISENSI, MASA_OFFLINE_MS } from "@/lib/lisensi";

// Font disimpan di repo (bukan diunduh dari Google saat build) supaya build Vercel tidak gagal bila Google Fonts bermasalah.
const jakarta = localFont({ src: "../fonts/plus-jakarta-sans-latin-wght-normal.woff2", variable: "--font-jakarta", weight: "200 800", display: "swap" });

export const metadata: Metadata = {
  title: { default: "WarungSkill: resep, HPP & jualan dari dapur rumah", template: "%s · WarungSkill" },
  description:
    "Mulai usaha makanan dari dapur rumah: resep siap jual, kalkulator HPP, catat jualan, desain promosi, toko online ke WhatsApp, dan asisten AI.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "WarungSkill", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#FFFAF5", width: "device-width", initialScale: 1, viewportFit: "cover" };

// Dijalankan browser sebelum JavaScript app dimuat: bila ada sesi masuk dan status pembeli yang masih
// berlaku tersimpan di perangkat, tandai <html data-lisensi="aktif"> supaya isi halaman langsung tampil
// (lihat .gerbang-pra di globals.css dan components/GerbangLisensi). Aturannya sama dengan cacheMasihBerlaku().
const SKRIP_LISENSI = `try{if(/(^|; )sb-[^=]+-auth-token/.test(document.cookie)){var c=JSON.parse(localStorage.getItem(${JSON.stringify(LS_LISENSI)})||"null"),n=Date.now();if(c&&c.status==="aktif"&&typeof c.waktu==="number"&&n-c.waktu<${MASA_OFFLINE_MS}&&c.waktu<=n+6e4)document.documentElement.setAttribute("data-lisensi","aktif")}}catch(e){}`;
const SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SKRIP_LISENSI }} />
        {/* Sambungan ke server data dibuka lebih awal, jadi data pertama tiba lebih cepat */}
        {SUPABASE && <link rel="preconnect" href={SUPABASE} crossOrigin="anonymous" />}
      </head>
      <body className="font-sans antialiased">
        {children}
        <Daring />
        <PantauGalat />
      </body>
    </html>
  );
}
