import TanyaResep from "./TanyaResep";
import { cariResep } from "@/data/katalog";

export default async function Halaman({ searchParams }: { searchParams: Promise<{ resep?: string }> }) {
  const r = cariResep((await searchParams).resep);
  return <TanyaResep r={r ? { slug: r.slug, nama: r.nama, satuan: r.satuan } : null} />;
}
