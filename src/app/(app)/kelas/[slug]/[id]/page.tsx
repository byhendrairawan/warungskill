import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KELAS } from "@/data/materi";
import PemutarMateri from "./PemutarMateri";

type Props = { params: Promise<{ slug: string; id: string }> };

export const generateStaticParams = () => KELAS.flatMap((k) => k.bagian.flatMap((b) => b.isi.map((m) => ({ slug: k.slug, id: m.id }))));
export const dynamicParams = false;

function cari(slug: string, id: string) {
  const k = KELAS.find((x) => x.slug === slug);
  if (!k) return null;
  const urut = k.bagian.flatMap((b) => b.isi);
  const i = urut.findIndex((m) => m.id === id);
  return i < 0 ? null : { k, m: urut[i], seb: urut[i - 1], ber: urut[i + 1], ke: i + 1, dari: urut.length };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const x = cari(slug, id);
  return x ? { title: `${x.m.judul} · ${x.k.judul}` } : {};
}

export default async function HalamanMateri({ params }: Props) {
  const { slug, id } = await params;
  const x = cari(slug, id);
  if (!x) notFound();
  return <PemutarMateri kelas={{ slug: x.k.slug, judul: x.k.judul }} m={x.m} seb={x.seb} ber={x.ber} ke={x.ke} dari={x.dari} />;
}
