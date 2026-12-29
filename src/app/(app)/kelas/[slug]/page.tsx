import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Nav";
import { Sampul, LencanaTonton } from "@/components/Sampul";
import { GambarDrive } from "@/components/GambarDrive";
import { ProgresKelas } from "@/components/ProgresKelas";
import { KELAS } from "@/data/materi";
import { LABEL_JENIS, hitungJenis, urlGambar, type JenisMateri } from "@/data/materi-tipe";
import { ChevronRight } from "lucide-react";
import { IkonBukuResep } from "@/components/ikon";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => KELAS.map((k) => ({ slug: k.slug }));
export const dynamicParams = false;

const cari = (slug: string) => KELAS.find((k) => k.slug === slug);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const k = cari((await params).slug);
  return k ? { title: k.judul, description: k.ringkas } : {};
}

const bersihkan = (judul: string) => judul.replace(/^\d+(\.\d+)?\.?\s+/, "");

export default async function HalamanSatuKelas({ params }: Props) {
  const k = cari((await params).slug);
  if (!k) notFound();
  const semua = k.bagian.flatMap((b) => b.isi);
  const n = hitungJenis(k);
  const ringkas = (["video", "pdf", "audio", "gambar", "dokumen"] as JenisMateri[]).filter((j) => n[j]).map((j) => `${n[j]} ${LABEL_JENIS[j].toLowerCase()}`).join(" · ");
  return (
    <main>
      <Header judul={k.judul} kembali="/kelas" />
      <p className="text-sm text-teks-2">{k.ringkas}</p>
      {ringkas && <p className="mt-1 mb-4 text-caption font-semibold text-teks-3">{ringkas}</p>}
      <ProgresKelas ids={semua.map((m) => m.id)} />
      {k.kelompok === "resep" && (
        <Link href={`/resep?ebook=${k.slug}`} className="mb-5 flex items-center gap-3 rounded-2xl bg-brand-100 p-4 active:bg-brand-200">
          <IkonBukuResep size={22} className="shrink-0 text-brand-700" aria-hidden />
          <span className="flex-1 text-sm">
            <span className="block font-extrabold">Lihat resepnya + hitungan HPP</span>
            Resep dari ebook ini sudah masuk ke menu Resep
          </span>
          <ChevronRight size={18} className="text-brand-700" />
        </Link>
      )}
      {!semua.length && (
        <p className="kartu p-4 text-sm text-teks-2">Materi kelas ini sudah dipindah ke menu Resep, lengkap dengan takaran, cara membuat, dan hitungan modal. Tekan tombol di atas untuk membukanya.</p>
      )}
      {k.bagian.map((b, i) => {
        const semuaGambar = b.isi.length > 6 && b.isi.every((m) => m.jenis === "gambar");
        return (
          <section key={i} className="mb-6">
            {b.judul && (k.bagian.length > 1 || b.judul.toLowerCase() !== k.judul.toLowerCase()) && (
              <h2 className="mb-2 text-lg font-extrabold">{b.judul} <span className="text-sm font-semibold text-teks-3">· {b.isi.length}</span></h2>
            )}
            {semuaGambar ? (
              <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                {b.isi.map((m, j) => (
                  <li key={m.id}>
                    <Link href={`/kelas/${k.slug}/${m.id}`} prefetch={false} className="block overflow-hidden rounded-2xl bg-white shadow-lembut active:scale-[.98]">
                      <GambarDrive src={urlGambar(m.id, 360)} prioritas={j < 4} />
                      <p className="line-clamp-2 px-2.5 py-2 text-sm font-bold leading-snug">{m.judul}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <ol className="kartu divide-y divide-garis overflow-hidden lg:grid lg:grid-cols-2 lg:gap-3 lg:divide-y-0 lg:overflow-visible lg:rounded-none lg:bg-transparent lg:shadow-none 2xl:grid-cols-3">
                {b.isi.map((m, j) => {
                  const lebar = m.jenis === "video" ? "w-28 aspect-video" : "w-14 aspect-[4/5]";
                  return (
                    <li key={m.id} className="lg:overflow-hidden lg:rounded-2xl lg:bg-white lg:shadow-lembut">
                      <Link href={`/kelas/${k.slug}/${m.id}`} prefetch={false} className="kartu-tekan flex h-full items-center gap-3 px-3 py-2.5">
                        <span className="relative shrink-0">
                          <Sampul id={m.id} jenis={m.jenis} lebar={m.jenis === "video" ? 240 : 120} prioritas={j < 4} className={`${lebar} rounded-xl`} />
                          <LencanaTonton id={m.id} jenis={m.jenis} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-base font-semibold leading-snug">{bersihkan(m.judul)}</p>
                          <p className="text-caption text-teks-3">{LABEL_JENIS[m.jenis]}{m.mb >= 1 ? ` · ${Math.round(m.mb)} MB` : ""}</p>
                        </div>
                        <ChevronRight size={16} className="shrink-0 text-teks-3" />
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
