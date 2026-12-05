"use client";
import Link from "next/link";
import { useTontonan } from "@/lib/tontonan";
import { PlayCircle, ChevronRight } from "lucide-react";

/** Bilah kemajuan satu kelas: berapa materi yang sudah dibuka di HP ini */
export function ProgresKelas({ ids }: { ids: string[] }) {
  const { ditonton } = useTontonan();
  const n = ids.filter((id) => ditonton.includes(id)).length;
  if (!n) return null;
  const persen = Math.round((n / ids.length) * 100);
  return (
    <div className="mb-4 rounded-2xl bg-untung-50 px-4 py-3">
      <p className="mb-1.5 flex justify-between text-xs font-bold text-untung"><span>{n} dari {ids.length} materi sudah dibuka</span><span>{persen}%</span></p>
      <div className="h-1.5 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={persen} aria-valuemin={0} aria-valuemax={100} aria-label="Kemajuan kelas">
        <div className="h-full rounded-full bg-untung" style={{ width: `${persen}%` }} />
      </div>
    </div>
  );
}

/** Kartu "Lanjutkan belajar" di halaman Kelas: materi terakhir yang dibuka */
export function LanjutkanBelajar() {
  const { terakhir } = useTontonan();
  if (!terakhir) return null;
  return (
    <Link href={`/kelas/${terakhir.kelas}/${terakhir.id}`} prefetch={false} className="kartu kartu-tekan mb-6 flex items-center gap-3 p-3.5">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-untung text-white"><PlayCircle size={22} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold text-untung">Lanjutkan belajar</span>
        <span className="block truncate font-extrabold">{terakhir.judul}</span>
        <span className="block truncate text-xs text-tinta/70">{terakhir.judulKelas}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-tinta/55" />
    </Link>
  );
}
