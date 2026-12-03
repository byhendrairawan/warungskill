import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WarungSkill",
    short_name: "WarungSkill",
    description: "Resep, kalkulator HPP, catat jualan & toko online untuk usaha kuliner rumahan",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFAF5",
    theme_color: "#C94A0A",
    lang: "id",
    orientation: "portrait",
    categories: ["food", "business", "productivity"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/ikon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/ikon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/ikon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Cari resep", url: "/resep" },
      { name: "Hitung HPP", url: "/hpp/baru" },
      { name: "Catat jualan", url: "/jualan" },
    ],
  };
}
