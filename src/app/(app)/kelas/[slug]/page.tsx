import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Nav";
import { KELAS } from "@/data/materi";
import { LABEL_JENIS, urlGambar, type JenisMateri } from "@/data/materi-tipe";
import { PlayCircle, FileText, Headphones, Image as Gambar, FileArchive, File, ChevronRight, BookOpen } from "lucide-react";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => KELAS.map((k) => ({ slug: k.slug }));
export const dynamicParams = false;

const cari = (slug: string) => KELAS.find((k) => k.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = cari((await params).slug);
  return k ? { title: k.judul, description: k.ringkas } : {};
}

export const IKON_JENIS: Record<JenisMateri, typeof File> = { video: PlayCircle, pdf: FileText, audio: Headphones, gambar: Gambar, zip: FileArchive, dokumen: File };

export default async function HalamanSatuKelas({ params }: Props) {
  const k = cari((await params).slug);
  if (!k) notFound();
  return (
    <main>
      <Header judul={k.judul} kembali="/kelas" />
      <p className="mb-4 text-sm text-tinta/80">{k.ringkas}</p>
      {k.kelompok === "resep" && (
        <Link href={`/resep?ebook=${k.slug}`} className="mb-5 flex items-center gap-3 rounded-[20px] bg-brand-100 p-4 active:bg-brand-200">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white"><BookOpen size={20} /></span>
          <span className="flex-1 text-sm">
            <span className="block font-extrabold">Lihat resepnya + hitungan HPP</span>
            Resep dari ebook ini sudah masuk ke menu Resep
          </span>
          <ChevronRight size={18} className="text-brand-700" />
        </Link>
      )}
      {k.bagian.map((b, i) => {
        const semuaGambar = b.isi.length > 6 && b.isi.every((m) => m.jenis === "gambar");
        return (
          <section key={i} className="mb-6">
            {b.judul && <h2 className="mb-2 text-lg font-extrabold">{b.judul}</h2>}
            {semuaGambar ? (
              <ul className="grid grid-cols-2 gap-2.5">
                {b.isi.map((m) => (
                  <li key={m.id}>
                    <Link href={`/kelas/${k.slug}/${m.id}`} className="block overflow-hidden rounded-2xl bg-white shadow-lembut active:scale-[.98]">
                      <img src={urlGambar(m.id, 400)} alt="" loading="lazy" decoding="async" width={400} height={400} className="aspect-square w-full bg-kertas object-cover" />
                      <p className="line-clamp-2 px-2.5 py-2 text-[13px] font-bold leading-snug">{m.judul}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <ol className="kartu divide-y divide-garis overflow-hidden">
                {b.isi.map((m) => {
                  const Ikon = IKON_JENIS[m.jenis];
                  return (
                    <li key={m.id}>
                      <Link href={`/kelas/${k.slug}/${m.id}`} className="kartu-tekan flex items-center gap-3 px-4 py-3">
                        <Ikon size={22} className="shrink-0 text-brand-700" aria-hidden />
                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] font-semibold leading-snug">{m.judul}</p>
                          <p className="text-xs text-tinta/65">{LABEL_JENIS[m.jenis]}{m.mb >= 1 ? ` · ${Math.round(m.mb)} MB` : ""}</p>
                        </div>
                        <ChevronRight size={16} className="shrink-0 text-tinta/40" />
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        );
      })}
    </main>
  );
}
