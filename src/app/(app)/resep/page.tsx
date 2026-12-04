import type { Metadata } from "next";
import DaftarResep from "./DaftarResep";
import { DAFTAR_KARTU } from "@/data/katalog";
import { KELAS } from "@/data/materi";

export const metadata: Metadata = { title: "Resep siap jual" };

export default function Halaman() {
  // Nama materi/ebook untuk filter /resep?ebook=<slug kelas>
  const ada = new Set(DAFTAR_KARTU.map((r) => r.sumber).filter(Boolean));
  const ebook = Object.fromEntries(KELAS.filter((k) => ada.has(k.slug)).map((k) => [k.slug, k.judul]));
  return <DaftarResep resep={DAFTAR_KARTU} ebook={ebook} />;
}
