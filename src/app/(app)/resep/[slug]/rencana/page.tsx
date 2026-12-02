import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cariResep, SEMUA_SLUG } from "@/data/katalog";
import RencanaJualan from "./Rencana";

type Props = { params: Promise<{ slug: string }> };

// Halaman resep dibuat statis saat build: cepat dibuka dan tidak memuat semua resep ke browser.
export const generateStaticParams = () => SEMUA_SLUG.map((slug) => ({ slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = cariResep((await params).slug);
  return r ? { title: `Rencana jualan ${r.nama}`, description: r.deskripsi } : {};
}

export default async function Halaman({ params }: Props) {
  const r = cariResep((await params).slug);
  if (!r) notFound();
  return <RencanaJualan r={r} />;
}
