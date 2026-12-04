"use client";
import Link from "next/link";
import { useState } from "react";
import { Header } from "@/components/Nav";
import { PerluMasuk } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";
import { LABEL_JENIS, urlBuka, urlGambar, urlPratinjau, urlUnduh, type Materi } from "@/data/materi-tipe";
import { ChevronLeft, ChevronRight, ExternalLink, Download, GraduationCap, Loader2 } from "lucide-react";

type Props = { kelas: { slug: string; judul: string }; m: Materi; seb?: Materi; ber?: Materi; ke: number; dari: number };

export default function PemutarMateri({ kelas, m, seb, ber, ke, dari }: Props) {
  const { user, siap } = useAuth();
  const [muat, setMuat] = useState(true);
  const kembali = `/kelas/${kelas.slug}`;

  if (siap && !user)
    return (
      <main>
        <Header judul={kelas.judul} kembali={kembali} />
        <PerluMasuk pesan="Daftar gratis untuk membuka materi kelas" ikon={GraduationCap} manfaat={["Video praktik, ebook resep, dan materi bisnis", "Bisa dibuka dari HP kapan saja", "Gratis, cukup pakai email"]} />
      </main>
    );

  const tinggi = m.jenis === "video" ? "aspect-video" : m.jenis === "audio" ? "h-28" : "h-[75dvh]";
  return (
    <main>
      <Header judul={kelas.judul} kembali={kembali} />
      <p className="text-xs font-semibold text-tinta/65">Materi {ke} dari {dari} · {LABEL_JENIS[m.jenis]}</p>
      <h2 className="mb-3 text-xl font-extrabold leading-snug">{m.judul}</h2>

      {m.jenis === "gambar" ? (
        <img src={urlGambar(m.id, 1600)} alt={m.judul} className="w-full rounded-2xl bg-kertas shadow-lembut" />
      ) : m.jenis === "zip" ? (
        <a href={urlUnduh(m.id)} target="_blank" rel="noopener" className="tombol w-full"><Download size={18} /> Unduh file ({Math.round(m.mb)} MB)</a>
      ) : (
        <div className={`relative -mx-1 overflow-hidden rounded-2xl bg-tinta/5 shadow-lembut ${tinggi}`}>
          {muat && <Loader2 size={28} className="absolute inset-0 m-auto animate-spin text-tinta/40" aria-label="Memuat" />}
          <iframe
            key={m.id}
            src={urlPratinjau(m.id)}
            title={m.judul}
            allow="autoplay; fullscreen"
            allowFullScreen
            onLoad={() => setMuat(false)}
            className="relative size-full border-0"
          />
        </div>
      )}

      {m.jenis !== "zip" && (
        <a href={urlBuka(m.id)} target="_blank" rel="noopener" className="mt-3 flex min-h-11 items-center justify-center gap-1.5 text-sm font-bold text-brand-700">
          Buka di Google Drive <ExternalLink size={15} />
        </a>
      )}
      {(m.jenis === "pdf" || m.jenis === "video") && m.mb > 30 && (
        <p className="text-center text-xs text-tinta/60">File cukup besar ({Math.round(m.mb)} MB). Pakai Wi-Fi supaya kuota hemat.</p>
      )}

      <nav aria-label="Materi lain" className="mt-5 grid grid-cols-2 gap-2.5">
        {seb ? (
          <Link href={`/kelas/${kelas.slug}/${seb.id}`} className="kartu kartu-tekan flex min-h-16 items-center gap-1.5 px-3 py-2.5 text-left text-[13px]">
            <ChevronLeft size={18} className="shrink-0 text-brand-700" />
            <span className="line-clamp-2 font-semibold">{seb.judul}</span>
          </Link>
        ) : <span />}
        {ber && (
          <Link href={`/kelas/${kelas.slug}/${ber.id}`} className="kartu kartu-tekan flex min-h-16 items-center justify-end gap-1.5 px-3 py-2.5 text-right text-[13px]">
            <span className="line-clamp-2 font-semibold">{ber.judul}</span>
            <ChevronRight size={18} className="shrink-0 text-brand-700" />
          </Link>
        )}
      </nav>
    </main>
  );
}
