import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KELAS } from "@/data/materi";
import { PANDUAN, panduanUntukVideo } from "@/data/panduan-geprek";
import { IsiPanduan } from "./IsiPanduan";
import PemutarMateri from "./PemutarMateri";

type Props = { params: Promise<{ slug: string; id: string }> };

export const generateStaticParams = () => KELAS.flatMap((k) => k.bagian.flatMap((b) => b.isi.map((m) => ({ slug: k.slug, id: m.id }))));
export const dynamicParams = false;

function cari(slug: string, id: string) {
  const k = KELAS.find((x) => x.slug === slug);
  if (!k) return null;
  const urut = k.bagian.flatMap((b) => b.isi);
  const i = urut.findIndex((m) => m.id === id);
  return i < 0 ? null : { k, urut, m: urut[i], seb: urut[i - 1], ber: urut[i + 1], ke: i + 1, dari: urut.length };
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
  const p = x.m.jenis === "panduan" ? PANDUAN[x.m.id] : undefined;
  const takaran = panduanUntukVideo(x.m.id);
  return (
    <PemutarMateri kelas={{ slug: x.k.slug, judul: x.k.judul }} m={x.m} seb={x.seb} ber={x.ber} ke={x.ke} dari={x.dari} takaran={x.urut.find((m) => m.id === takaran)}>
      {p && <IsiPanduan p={p} video={x.urut.filter((m) => p.video.includes(m.id))} kelas={x.k.slug} />}
    </PemutarMateri>
  );
}
