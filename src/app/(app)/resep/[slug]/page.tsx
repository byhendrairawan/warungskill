import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cariResep, SEMUA_SLUG } from "@/data/katalog";
import { resepMirip } from "@/data/mirip";
import { KELAS } from "@/data/materi";
import DetailResep from "./DetailResep";

type Props = { params: Promise<{ slug: string }> };

// Halaman resep dibuat statis saat build: cepat dibuka dan tidak memuat semua resep ke browser.
export const generateStaticParams = () => SEMUA_SLUG.map((slug) => ({ slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = cariResep((await params).slug);
  return r ? { title: r.nama, description: r.deskripsi } : {};
}

export default async function Halaman({ params }: Props) {
  const r = cariResep((await params).slug);
  if (!r) notFound();
  const kelas = r.sumber ? KELAS.find((k) => k.slug === r.sumber) : undefined;
  return <DetailResep r={r} mirip={resepMirip(r)} sumber={kelas && { slug: kelas.slug, judul: kelas.judul }} />;
}
