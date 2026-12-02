import DaftarHpp from "./DaftarHpp";
import { DAFTAR_KARTU } from "@/data/katalog";

export default function Halaman() {
  return <DaftarHpp resep={DAFTAR_KARTU} />;
}
