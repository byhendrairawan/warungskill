import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Nav";
import { KELAS } from "@/data/materi";
import { KELOMPOK, LABEL_JENIS, hitungJenis, type KelompokKelas, type JenisMateri } from "@/data/materi-tipe";
import { ChevronRight, GraduationCap, PlayCircle, FileText, Headphones, Image as Gambar } from "lucide-react";

export const metadata: Metadata = { title: "Kelas & Materi", description: "Kursus bisnis kuliner, ebook resep, dan materi pemasaran WarungSkill." };

const IKON = { kursus: PlayCircle, resep: FileText, bisnis: GraduationCap } as const;

function ringkasJenis(n: Partial<Record<JenisMateri, number>>) {
  return (["video", "pdf", "audio", "gambar", "dokumen"] as JenisMateri[])
    .filter((j) => n[j])
    .map((j) => `${n[j]} ${LABEL_JENIS[j].toLowerCase()}`)
    .join(" · ");
}

export default function HalamanKelas() {
  const total = KELAS.reduce((a, k) => a + k.bagian.reduce((b, x) => b + x.isi.length, 0), 0);
  return (
    <main>
      <Header judul="Kelas & Materi" kembali="/" />
      <section className="mb-6 flex items-center gap-3.5 rounded-[20px] bg-brand-100 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white"><GraduationCap size={22} /></span>
        <p className="text-sm leading-snug">
          <span className="block text-[15px] font-extrabold">{KELAS.length} kelas, {total} materi</span>
          Belajar dari video praktik, ebook resep, dan materi bisnis. Bisa dibuka dari HP kapan saja.
        </p>
      </section>
      <Link href="/kelas/video" className="kartu kartu-tekan mb-6 flex items-center gap-3 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-900 text-white"><PlayCircle size={22} aria-hidden /></span>
        <span className="min-w-0 flex-1"><span className="block font-extrabold">Video singkat per topik</span><span className="block text-xs text-tinta/70">Ojol, rating, promo, sambal, pentol, dimsum</span></span>
        <ChevronRight size={18} className="shrink-0 text-tinta/55" />
      </Link>
      {(Object.keys(KELOMPOK) as KelompokKelas[]).map((g) => {
        const Ikon = IKON[g];
        return (
          <section key={g} className="mb-6">
            <h2 className="text-lg font-extrabold">{KELOMPOK[g].judul}</h2>
            <p className="mb-2 text-xs text-tinta/70">{KELOMPOK[g].sub}</p>
            <ul className="kartu divide-y divide-garis overflow-hidden">
              {KELAS.filter((k) => k.kelompok === g).map((k) => (
                <li key={k.slug}>
                  <Link href={`/kelas/${k.slug}`} className="kartu-tekan flex items-center gap-3 px-4 py-3.5">
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700"><Ikon size={22} strokeWidth={2} aria-hidden /></span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold leading-snug">{k.judul}</p>
                      <p className="text-xs text-tinta/70">{ringkasJenis(hitungJenis(k))}</p>
                    </div>
                    <ChevronRight size={18} className="shrink-0 text-tinta/55" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="flex items-center gap-1.5 text-xs text-tinta/65"><Headphones size={14} /> Audio & <Gambar size={14} /> gambar ikut tersedia di kelas terkait.</p>
    </main>
  );
}
