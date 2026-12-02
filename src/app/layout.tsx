import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Daring } from "@/components/Daring";

// Font disimpan di repo (bukan diunduh dari Google saat build) supaya build Vercel tidak gagal bila Google Fonts bermasalah.
const jakarta = localFont({ src: "../fonts/plus-jakarta-sans-latin-wght-normal.woff2", variable: "--font-jakarta", weight: "200 800", display: "swap" });
const bricolage = localFont({ src: "../fonts/bricolage-grotesque-latin-wght-normal.woff2", variable: "--font-bricolage", weight: "200 800", display: "swap" });

export const metadata: Metadata = {
  title: { default: "WarungSkill: resep, HPP & jualan dari dapur rumah", template: "%s · WarungSkill" },
  description:
    "Mulai usaha makanan dari dapur rumah: resep siap jual, kalkulator HPP, catat jualan, desain promosi, toko online ke WhatsApp, dan asisten AI.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "WarungSkill", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#1F7A4D", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${jakarta.variable} ${bricolage.variable}`}>
      <body className="font-sans antialiased">
        {children}
        <Daring />
      </body>
    </html>
  );
}
