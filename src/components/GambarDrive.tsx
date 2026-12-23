"use client";
import { Image as IkonGambar } from "lucide-react";
import { useFotoGagal } from "@/lib/foto-gagal";

/** Gambar persegi dari Google Drive; bila gagal dimuat, tampil bidang polos berikon (bukan ikon gambar rusak) */
export function GambarDrive({ src, prioritas }: { src: string; prioritas?: boolean }) {
  const foto = useFotoGagal(src);
  if (foto.gagal) return <span className="grid aspect-square w-full place-items-center bg-kertas text-teks-3"><IkonGambar size={28} strokeWidth={1.75} aria-hidden /></span>;
  return <img {...foto.props} src={src} alt="" loading={prioritas ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" width={360} height={360} className="aspect-square w-full bg-kertas object-cover" />;
}
