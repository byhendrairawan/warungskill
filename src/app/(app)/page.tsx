import Beranda from "./Beranda";
import { DAFTAR_KARTU } from "@/data/katalog";

export default function Halaman() {
  return <Beranda resep={DAFTAR_KARTU} />;
}
