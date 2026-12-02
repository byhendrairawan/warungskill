import Favorit from "./Favorit";
import { DAFTAR_KARTU } from "@/data/katalog";

export default function Halaman() {
  return <Favorit resep={DAFTAR_KARTU} />;
}
