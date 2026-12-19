import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Nav";
import { Sampul } from "@/components/Sampul";
import { LanjutkanBelajar } from "@/components/ProgresKelas";
import { KELAS } from "@/data/materi";
import { TOPIK_VIDEO } from "@/data/video-singkat";
import { KELOMPOK, LABEL_JENIS, hitungJenis, type KelompokKelas, type JenisMateri, type Kelas } from "@/data/materi-tipe";
import { ChevronRight, GraduationCap, PlayCircle } from "lucide-react";

export const metadata: Metadata = { title: "Kelas & Materi", description: "Kursus bisnis kuliner, ebook resep, dan materi pemasaran WarungSkill." };

function ringkasJenis(n: Partial<Record<JenisMateri, number>>) {
  return (["video", "pdf", "audio", "gambar", "dokumen"] as JenisMateri[])
    .filter((j) => n[j])
    .map((j) => `${n[j]} ${LABEL_JENIS[j].toLowerCase()}`)
    .join(" · ");
}

/** Materi yang dipakai sebagai sampul kelas: video dulu, lalu gambar/PDF */
function sampulKelas(k: Kelas) {
  const isi = k.bagian.flatMap((b) => b.isi);
  return isi.find((m) => m.jenis === "video") ?? isi.find((m) => m.jenis === "gambar") ?? isi.find((m) => m.jenis === "pdf") ?? isi[0];
}

export default function HalamanKelas() {
  const total = KELAS.reduce((a, k) => a + k.bagian.reduce((b, x) => b + x.isi.length, 0), 0);
  const totalVideo = TOPIK_VIDEO.reduce((a, t) => a + t.video.length, 0);
  return (
    <main>
      <Header judul="Kelas & Materi" kembali="/" />
      <section className="mb-5 flex items-center gap-3.5 rounded-2xl bg-brand-100 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white"><GraduationCap size={22} /></span>
        <p className="text-sm leading-snug">
          <span className="block text-base font-extrabold">{KELAS.length} kelas, {total} materi</span>
          Belajar dari video praktik, ebook resep, dan materi bisnis. Bisa dibuka dari HP kapan saja.
        </p>
      </section>

      <LanjutkanBelajar />

      <section className="mb-6">
        <div className="mb-2 flex items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold">Video singkat per topik</h2>
            <p className="text-caption text-teks-2">{totalVideo} video pilihan, ditonton sambil istirahat</p>
          </div>
          <Link href="/kelas/video" className="flex min-h-11 shrink-0 items-center text-sm font-bold text-brand-700">Semua <ChevronRight size={16} /></Link>
        </div>
        <ul className="gulir-x -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
          {TOPIK_VIDEO.map((t, i) => (
            <li key={t.k} className="w-40 shrink-0 snap-start">
              <Link href={`/kelas/video#${t.k}`} prefetch={false} className="kartu kartu-tekan block overflow-hidden">
                <span className="relative block">
                  <Sampul id={t.video[0].id} jenis="video" lebar={320} prioritas={i < 2} className="aspect-video w-full" />
                  <span className="absolute right-1.5 bottom-1.5 rounded-full bg-black/65 px-2 py-0.5 text-caption font-bold text-white">{t.video.length} video</span>
                </span>
                <span className="line-clamp-2 min-h-11 px-2.5 py-2 text-sm font-bold leading-snug">{t.judul.replace(/^Praktik: /, "")}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {(Object.keys(KELOMPOK) as KelompokKelas[]).map((g) => (
        <section key={g} className="mb-6">
          <h2 className="text-lg font-extrabold">{KELOMPOK[g].judul}</h2>
          <p className="mb-2 text-caption text-teks-2">{KELOMPOK[g].sub}</p>
          <ul className="kartu divide-y divide-garis overflow-hidden">
            {KELAS.filter((k) => k.kelompok === g).map((k) => {
              const s = sampulKelas(k);
              const ringkas = ringkasJenis(hitungJenis(k));
              return (
                <li key={k.slug}>
                  <Link href={`/kelas/${k.slug}`} prefetch={false} className="kartu-tekan flex items-center gap-3 px-3 py-3">
                    {s ? (
                      <Sampul id={s.id} jenis={s.jenis} lebar={160} className={`${s.jenis === "video" ? "w-20 aspect-video" : "w-12 aspect-[4/5]"} shrink-0 rounded-xl`} />
                    ) : (
                      <Sampul id="" jenis="zip" className="w-12 aspect-[4/5] shrink-0 rounded-xl" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-bold leading-snug">{k.judul}</p>
                      <p className="text-caption text-teks-2">{ringkas || "Resepnya ada di menu Resep"}</p>
                    </div>
                    <ChevronRight size={18} className="shrink-0 text-teks-3" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="flex items-center gap-1.5 text-caption text-teks-3"><PlayCircle size={14} /> Video diputar dari Google Drive. Pakai Wi-Fi supaya kuota hemat.</p>
    </main>
  );
}
