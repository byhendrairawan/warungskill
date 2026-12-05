import type { Metadata } from "next";
import DariBahan from "./DariBahan";

export const metadata: Metadata = { title: "Masak dari bahan di rumah" };

export default function Halaman() {
  return <DariBahan />;
}
