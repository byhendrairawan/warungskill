"use client";
// Gambar sampul materi dari Google Drive (cuplikan video / halaman depan PDF).
// Bila Drive tidak punya cuplikan, tampil latar polos berikon supaya kartu tetap rapi.
import { useState } from "react";
import { PlayCircle, FileText, Headphones, File, Check } from "lucide-react";
import { urlGambar, type JenisMateri } from "@/data/materi-tipe";
import { useTontonan } from "@/lib/tontonan";

const IKON = { video: PlayCircle, pdf: FileText, audio: Headphones, gambar: File, dokumen: File, zip: File } as const;

export function Sampul({ id, jenis, lebar = 320, className = "", prioritas }: { id: string; jenis: JenisMateri; lebar?: number; className?: string; prioritas?: boolean }) {
  const [gagal, setGagal] = useState(jenis === "audio" || jenis === "zip");
  const Ikon = IKON[jenis];
  return (
    <span className={`relative block overflow-hidden bg-gradient-to-br from-brand-100 to-kertas ${className}`}>
      {gagal ? (
        <Ikon size={26} strokeWidth={1.8} className="absolute inset-0 m-auto text-brand-600" aria-hidden />
      ) : (
        <img
          src={urlGambar(id, lebar)}
          alt=""
          loading={prioritas ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setGagal(true)}
          className="size-full object-cover"
        />
      )}
    </span>
  );
}

/** Lencana kecil di pojok sampul: ikon putar, atau centang bila sudah ditonton */
export function LencanaTonton({ id, jenis }: { id: string; jenis: JenisMateri }) {
  const { ditonton } = useTontonan();
  if (ditonton.includes(id))
    return <span className="absolute right-1 bottom-1 grid size-6 place-items-center rounded-full bg-untung text-white shadow" aria-label="Sudah dibuka"><Check size={14} strokeWidth={3} /></span>;
  if (jenis !== "video") return null;
  return <span className="absolute inset-0 m-auto grid size-8 place-items-center rounded-full bg-black/45 text-white"><PlayCircle size={20} aria-hidden /></span>;
}
