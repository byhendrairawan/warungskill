import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Nav";
import { Sampul, LencanaTonton } from "@/components/Sampul";
import { TOPIK_VIDEO } from "@/data/video-singkat";
import { ChevronRight } from "lucide-react";

export const metadata: Metadata = { title: "Kelas video singkat", description: "Video pilihan per topik: jualan di ojol, rating, promo, ayam geprek, sambal, pentol, dimsum." };

const GRUP = [
  { k: "bisnis", judul: "Topik bisnis", sub: "Pelajaran singkat untuk mulai & membesarkan usaha" },
  { k: "praktik", judul: "Praktik resep", sub: "Tonton langsung cara membuatnya" },
] as const;

const bersihkan = (judul: string) => judul.replace(/^\d+(\.\d+)?\.?\s*/, "");

export default function KelasVideo() {
  let urutan = 0;
  return (
    <main>
      <Header judul="Video Singkat" kembali="/kelas" />
      <p className="text-sm text-teks-2">Video pilihan dari materi kelas, dikelompokkan per topik supaya bisa ditonton sambil istirahat.</p>
      <nav aria-label="Topik" className="gulir-x sticky top-[60px] z-10 -mx-4 mt-3 flex gap-2 overflow-x-auto bg-krem/95 px-4 py-2 backdrop-blur">
        {TOPIK_VIDEO.map((t) => <a key={t.k} href={`#${t.k}`} className="chip shrink-0 text-caption">{t.judul.replace(/^Praktik: /, "")}</a>)}
      </nav>
      {GRUP.map((g) => (
        <section key={g.k} className="mt-5">
          <h2 className="text-lg font-extrabold">{g.judul}</h2>
          <p className="text-caption text-teks-2">{g.sub}</p>
          {TOPIK_VIDEO.filter((t) => t.grup === g.k).map((t) => (
            <section key={t.k} id={t.k} className="mt-4 scroll-mt-32">
              <h3 className="font-bold">{t.judul}</h3>
              <p className="text-caption text-teks-2">{t.sub} · {t.video.length} video</p>
              <ul className="mt-2 grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
                {t.video.map((v) => (
                  <li key={v.id}>
                    <Link href={`/kelas/${v.kelas}/${v.id}`} prefetch={false} className="kartu kartu-tekan block h-full overflow-hidden">
                      <span className="relative block">
                        <Sampul id={v.id} jenis="video" lebar={320} prioritas={urutan++ < 4} className="aspect-video w-full" />
                        <LencanaTonton id={v.id} jenis="video" />
                      </span>
                      <span className="block px-2.5 py-2">
                        <span className="line-clamp-2 text-sm font-bold leading-snug">{bersihkan(v.judul)}</span>
                        <span className="text-caption text-teks-3">{v.mb >= 1 ? `${Math.round(v.mb)} MB` : "YouTube"}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </section>
      ))}
      <Link href="/kelas" className="kartu kartu-tekan mt-6 flex items-center gap-3 p-4">
        <span className="flex-1 text-sm"><b className="block">Lihat semua kelas & materi</b><span className="text-teks-2">Kursus lengkap, ebook resep, dan materi bisnis</span></span>
        <ChevronRight size={18} className="text-teks-3" />
      </Link>
    </main>
  );
}
