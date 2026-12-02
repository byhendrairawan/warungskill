import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });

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
    <html lang="id">
      <body className={`${jakarta.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
