import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WarungSkill",
    short_name: "WarungSkill",
    description: "Resep, kalkulator HPP, catat jualan & toko online untuk usaha kuliner rumahan",
    start_url: "/",
    display: "standalone",
    background_color: "#FFF9EF",
    theme_color: "#1F7A4D",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
