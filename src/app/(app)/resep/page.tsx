import type { Metadata } from "next";
import DaftarResep from "./DaftarResep";
import { DAFTAR_KARTU } from "@/data/katalog";

export const metadata: Metadata = { title: "Resep siap jual" };

export default function Halaman() {
  return <DaftarResep resep={DAFTAR_KARTU} />;
}
