import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Nav";
import { TOPIK_VIDEO } from "@/data/video-singkat";
import { PlayCircle, ChevronRight } from "lucide-react";

export const metadata: Metadata = { title: "Kelas video singkat", description: "Video pilihan per topik: jualan di ojol, rating, promo, sambal, pentol, dimsum." };

const GRUP = [
  { k: "bisnis", judul: "Topik bisnis", sub: "Pelajaran singkat untuk mulai & membesarkan usaha" },
  { k: "praktik", judul: "Praktik resep", sub: "Tonton langsung cara membuatnya" },
] as const;

export default function KelasVideo() {
  return (
    <main>
      <Header judul="Video Singkat" kembali="/kelas" />
      <p className="text-sm text-tinta/70">Video pilihan dari materi kelas, dikelompokkan per topik supaya bisa ditonton sambil istirahat.</p>
      <nav aria-label="Topik" className="gulir-x -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {TOPIK_VIDEO.map((t) => <a key={t.k} href={`#${t.k}`} className="chip shrink-0 text-xs">{t.judul.replace(/^Praktik: /, "")}</a>)}
      </nav>
      {GRUP.map((g) => (
        <section key={g.k} className="mt-6">
          <h2 className="text-lg font-extrabold">{g.judul}</h2>
          <p className="text-xs text-tinta/70">{g.sub}</p>
          {TOPIK_VIDEO.filter((t) => t.grup === g.k).map((t) => (
            <section key={t.k} id={t.k} className="mt-3 scroll-mt-20">
              <h3 className="font-bold">{t.judul}</h3>
              <p className="text-xs text-tinta/70">{t.sub} · {t.video.length} video</p>
              <ul className="kartu mt-2 divide-y divide-garis overflow-hidden">
                {t.video.map((v, i) => (
                  <li key={v.id}>
                    <Link href={`/kelas/${v.kelas}/${v.id}`} className="kartu-tekan flex min-h-14 items-center gap-3 px-4 py-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-extrabold text-brand-700">{i + 1}</span>
                      <span className="min-w-0 flex-1 text-sm font-semibold leading-snug">{v.judul.replace(/^\d+(\.\d+)?\.?\s*/, "")}</span>
                      <PlayCircle size={20} className="shrink-0 text-brand-700" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </section>
      ))}
      <Link href="/kelas" className="kartu kartu-tekan mt-6 flex items-center gap-3 p-4">
        <span className="flex-1 text-sm"><b className="block">Lihat semua kelas & materi</b><span className="text-tinta/70">Kursus lengkap, ebook resep, dan materi bisnis</span></span>
        <ChevronRight size={18} className="text-tinta/55" />
      </Link>
    </main>
  );
}
