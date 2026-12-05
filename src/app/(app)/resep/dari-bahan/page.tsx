import type { Metadata } from "next";
import { DAFTAR_KARTU } from "@/data/katalog";
import DariBahan from "./DariBahan";

export const metadata: Metadata = { title: "Masak dari bahan di rumah" };

export default function Halaman() {
  return <DariBahan resep={DAFTAR_KARTU} />;
}
