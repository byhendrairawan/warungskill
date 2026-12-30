import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ExternalLink } from "lucide-react";
import { Lencana } from "@/components/dasar";
import { Header } from "@/components/Nav";
import { SEMUA_KASUS } from "@/data/studi-latihan";
import { Keputusan } from "./Keputusan";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => SEMUA_KASUS.map(({ slug }) => ({ slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const k = SEMUA_KASUS.find((x) => x.slug === slug);
  return k ? { title: k.judul, description: k.ringkas } : {};
}

export default async function Halaman({ params }: Props) {
  const { slug } = await params;
  const i = SEMUA_KASUS.findIndex((x) => x.slug === slug);
  const k = SEMUA_KASUS[i];
  if (!k) notFound();
  const lanjut = SEMUA_KASUS[(i + 1) % SEMUA_KASUS.length];
  return (
    <main className="halaman-sempit">
      <Header judul="Studi Kasus" kembali="/studi-kasus" />
      <article>
        <Lencana nada={k.jenis === "nyata" ? "info" : "peringatan"}>{k.jenis === "nyata" ? "Kisah nyata" : "Contoh, bukan orang sungguhan"}</Lencana>
        <h2 className="mt-2 text-2xl leading-tight font-extrabold">{k.judul}</h2>
        <p className="mt-1 text-sm text-teks-2">{k.usaha}</p>
        <div className="mt-4 space-y-3 text-base leading-relaxed">{k.situasi.map((s) => <p key={s}>{s}</p>)}</div>
        <dl className="kartu mt-4 divide-y divide-garis px-4 py-1">
          {k.angka.map((a) => (
            <div key={a.label} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="min-w-0 text-sm text-teks-2">{a.label}{a.ket && <span className="block text-caption text-teks-3">{a.ket}</span>}</dt>
              <dd className="text-right font-extrabold">{a.nilai}</dd>
            </div>
          ))}
        </dl>
        <Keputusan k={k} />
        {k.sumber && (
          <p className="mt-6 border-t border-garis pt-3 text-caption text-teks-2">
            Diringkas dari{" "}
            <a href={k.sumber.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-bold text-brand-700 underline-offset-2 hover:underline">{k.sumber.nama}<ExternalLink size={14} aria-hidden /></a>, terbit {k.sumber.terbit}. {k.sumber.catatan} Keadaan usahanya sekarang bisa sudah berubah.
          </p>
        )}
      </article>
      <Link href={`/studi-kasus/${lanjut.slug}`} className="kartu kartu-tekan mt-6 flex min-h-16 items-center gap-3 px-4 py-3">
        <span className="min-w-0 flex-1"><span className="block text-caption text-teks-3">Kasus berikutnya</span><span className="block font-bold">{lanjut.judul}</span></span>
        <ChevronRight size={18} aria-hidden className="shrink-0 text-teks-3" />
      </Link>
    </main>
  );
}
