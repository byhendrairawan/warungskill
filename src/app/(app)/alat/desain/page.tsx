import { DAFTAR_KARTU } from "@/data/katalog";
import { FOTO_RESEP } from "@/data/foto-resep";
import Desain, { type FotoPilihan } from "./Desain";

const FOTO: FotoPilihan[] = DAFTAR_KARTU.filter((r) => FOTO_RESEP.has(r.slug)).map((r) => ({ slug: r.slug, nama: r.nama, harga: r.hargaJual }));

export default function Page() {
  return <Desain fotoResep={FOTO} />;
}
