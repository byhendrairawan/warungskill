import type { Metadata } from "next";
import PanduanIzin from "./PanduanIzin";

export const metadata: Metadata = { title: "Panduan izin usaha", description: "Langkah mengurus NIB, SPP-IRT (PIRT), dan sertifikat halal gratis untuk usaha makanan rumahan." };

export default function Halaman() {
  return <PanduanIzin />;
}
