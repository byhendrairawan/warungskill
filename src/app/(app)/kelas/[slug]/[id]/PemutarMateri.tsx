"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Header } from "@/components/Nav";
import { PerluMasuk } from "@/components/ui";
import { Sampul } from "@/components/Sampul";
import { useAuth } from "@/components/AuthProvider";
import { catatTonton } from "@/lib/tontonan";
import { LABEL_JENIS, urlBuka, urlGambar, urlPratinjau, urlUnduh, type Materi } from "@/data/materi-tipe";
import { ChevronLeft, ChevronRight, ExternalLink, Download, GraduationCap, Loader2, Play, BookOpen, Headphones, List } from "lucide-react";

type Props = { kelas: { slug: string; judul: string }; m: Materi; seb?: Materi; ber?: Materi; ke: number; dari: number };

const AJAKAN: Partial<Record<Materi["jenis"], { teks: string; Ikon: typeof Play }>> = {
  video: { teks: "Putar video", Ikon: Play },
  pdf: { teks: "Baca PDF di sini", Ikon: BookOpen },
  dokumen: { teks: "Buka dokumen", Ikon: BookOpen },
  audio: { teks: "Dengarkan audio", Ikon: Headphones },
};

export default function PemutarMateri(p: Props) {
  // key: pindah materi (sebelum/berikut) = pemutar baru, tidak membawa iframe lama
  return <Isi key={p.m.id} {...p} />;
}

function Isi({ kelas, m, seb, ber, ke, dari }: Props) {
  const { user, siap } = useAuth();
  // Pemutar Google Drive berat (beberapa MB skrip). Baru dimuat setelah ditekan.
  const [aktif, setAktif] = useState(false);
  const [muat, setMuat] = useState(true);
  const kembali = `/kelas/${kelas.slug}`;

  useEffect(() => {
    if (user) catatTonton({ kelas: kelas.slug, judulKelas: kelas.judul, id: m.id, judul: m.judul, jenis: m.jenis });
  }, [user, kelas.slug, kelas.judul, m.id, m.judul, m.jenis]);

  if (siap && !user)
    return (
      <main>
        <Header judul={kelas.judul} kembali={kembali} />
        <PerluMasuk pesan="Daftar gratis untuk membuka materi kelas" ikon={GraduationCap} manfaat={["Video praktik, ebook resep, dan materi bisnis", "Bisa dibuka dari HP kapan saja", "Gratis, cukup pakai email"]} />
      </main>
    );

  const tinggi = m.jenis === "video" ? "aspect-video" : m.jenis === "audio" ? "h-28" : "h-[75dvh]";
  const ajakan = AJAKAN[m.jenis];
  return (
    <main>
      <Header judul={kelas.judul} kembali={kembali} />
      <p className="text-xs font-semibold text-tinta/65">Materi {ke} dari {dari} · {LABEL_JENIS[m.jenis]}{m.mb >= 1 ? ` · ${Math.round(m.mb)} MB` : ""}</p>
      <h2 className="mb-3 text-xl font-extrabold leading-snug">{m.judul}</h2>

      {m.jenis === "gambar" ? (
        <a href={urlGambar(m.id, 1600)} target="_blank" rel="noopener" className="block">
          <img src={urlGambar(m.id, 1000)} alt={m.judul} referrerPolicy="no-referrer" className="w-full rounded-2xl bg-kertas shadow-lembut" />
        </a>
      ) : m.jenis === "zip" ? (
        <a href={urlUnduh(m.id)} target="_blank" rel="noopener" className="tombol w-full"><Download size={18} /> Unduh file ({Math.round(m.mb)} MB)</a>
      ) : !aktif && ajakan ? (
        <button
          type="button"
          onClick={() => setAktif(true)}
          className={`group relative -mx-1 block w-[calc(100%+0.5rem)] overflow-hidden rounded-2xl bg-brand-900 text-left shadow-lembut ${m.jenis === "audio" ? "h-28" : m.jenis === "video" ? "aspect-video" : "aspect-[4/3]"}`}
        >
          {m.jenis !== "audio" && <Sampul id={m.id} jenis={m.jenis} lebar={800} prioritas className="absolute inset-0 opacity-90" />}
          <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <span className="absolute inset-0 m-auto flex h-14 w-fit items-center gap-2 rounded-full bg-white px-5 font-extrabold text-tinta shadow-lg transition group-active:scale-95">
            <ajakan.Ikon size={20} className="fill-brand-600 text-brand-600" aria-hidden /> {ajakan.teks}
          </span>
        </button>
      ) : (
        <div className={`relative -mx-1 overflow-hidden rounded-2xl bg-tinta/5 shadow-lembut ${tinggi}`}>
          {muat && <Loader2 size={28} className="absolute inset-0 m-auto animate-spin text-tinta/40" aria-label="Memuat" />}
          <iframe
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
          {m.jenis === "video" ? "Video tidak jalan? Buka di Google Drive" : "Buka di Google Drive"} <ExternalLink size={15} />
        </a>
      )}
      {(m.jenis === "pdf" || m.jenis === "video") && m.mb > 30 && (
        <p className="text-center text-xs text-tinta/65">File cukup besar ({Math.round(m.mb)} MB). Pakai Wi-Fi supaya kuota hemat.</p>
      )}

      <nav aria-label="Materi lain" className="mt-5 grid grid-cols-2 gap-2.5">
        {seb ? (
          <Link href={`/kelas/${kelas.slug}/${seb.id}`} prefetch={false} className="kartu kartu-tekan flex min-h-16 items-center gap-1.5 px-3 py-2.5 text-left text-[13px]">
            <ChevronLeft size={18} className="shrink-0 text-brand-700" />
            <span className="line-clamp-2 font-semibold">{seb.judul}</span>
          </Link>
        ) : <span />}
        {ber && (
          <Link href={`/kelas/${kelas.slug}/${ber.id}`} prefetch={false} className="kartu kartu-tekan flex min-h-16 items-center justify-end gap-1.5 px-3 py-2.5 text-right text-[13px]">
            <span className="line-clamp-2 font-semibold">{ber.judul}</span>
            <ChevronRight size={18} className="shrink-0 text-brand-700" />
          </Link>
        )}
      </nav>
      <Link href={kembali} prefetch={false} className="mt-3 flex min-h-11 items-center justify-center gap-1.5 text-sm font-bold text-tinta/70">
        <List size={16} /> Semua materi di kelas ini
      </Link>
    </main>
  );
}
