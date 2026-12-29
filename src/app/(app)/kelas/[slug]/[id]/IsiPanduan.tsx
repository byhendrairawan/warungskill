import Link from "next/link";
import { Kotak } from "@/components/dasar";
import type { Panduan } from "@/data/panduan-geprek";
import type { Materi } from "@/data/materi-tipe";
import { ChevronRight, PlayCircle } from "lucide-react";
import { IkonBukuResep } from "@/components/ikon";

/** Panduan tertulis: bahan dan langkah per bagian, lalu tautan ke video dan resep yang sejalan */
export function IsiPanduan({ p, video, kelas }: { p: Panduan; video: Materi[]; kelas: string }) {
  return (
    <>
      {p.pembuka && <p className="mb-3 text-base text-teks-2">{p.pembuka}</p>}
      <div className="space-y-3">
        {p.bagian.map((b) => (
          <section key={b.judul} className="kartu flex items-start gap-3 p-4">
            {b.foto && <img src={`/resep/kecil/${b.foto}.webp`} alt="" loading="lazy" decoding="async" width={112} height={84} className="aspect-[4/3] w-28 shrink-0 rounded-xl bg-kertas object-cover" />}
            <div className="min-w-0 flex-1">
            <h3 className="text-lg font-extrabold">{b.judul}</h3>
            {b.bahan && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-base leading-relaxed">
                {b.bahan.map((x) => <li key={x}>{x}</li>)}
              </ul>
            )}
            {b.langkah && (b.langkah.length > 1 ? (
              <ol className="mt-3 list-decimal space-y-2 border-t border-garis pt-3 pl-5 text-base leading-relaxed">
                {b.langkah.map((x) => <li key={x}>{x}</li>)}
              </ol>
            ) : (
              <p className="mt-2 text-base leading-relaxed">{b.langkah[0]}</p>
            ))}
            {b.catatan && <p className="mt-2 text-sm text-teks-2">{b.catatan}</p>}
            </div>
          </section>
        ))}
      </div>
      {p.catatan && <div className="mt-3"><Kotak nada="netral">{p.catatan}</Kotak></div>}

      <h3 className="mt-6 mb-2 text-lg font-extrabold">Tonton caranya</h3>
      <ul className="kartu divide-y divide-garis overflow-hidden">
        {video.map((v) => (
          <li key={v.id}>
            <Link href={`/kelas/${kelas}/${v.id}`} prefetch={false} className="kartu-tekan flex min-h-14 items-center gap-3 px-4 py-2.5">
              <PlayCircle size={20} className="shrink-0 text-brand-700" aria-hidden />
              <span className="min-w-0 flex-1 text-sm font-semibold">{v.judul}</span>
              <ChevronRight size={16} className="shrink-0 text-teks-3" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>

      <h3 className="mt-6 text-lg font-extrabold">Resep dengan hitungan HPP</h3>
      <p className="mb-2 text-sm text-teks-2">Takarannya sudah disesuaikan untuk sekali masak, jadi ada angka yang berbeda dari panduan ini.</p>
      <ul className="kartu divide-y divide-garis overflow-hidden">
        {p.resep.map((r) => (
          <li key={r.href}>
            <Link href={r.href} prefetch={false} className="kartu-tekan flex min-h-14 items-center gap-3 px-4 py-2.5">
              <IkonBukuResep size={22} className="shrink-0 text-brand-700" aria-hidden />
              <span className="min-w-0 flex-1 text-sm font-semibold">{r.teks}</span>
              <ChevronRight size={16} className="shrink-0 text-teks-3" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
