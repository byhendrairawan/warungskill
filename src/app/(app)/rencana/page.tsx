import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/Nav";
import { Memuat } from "@/components/ui";
import RencanaUsaha from "./RencanaUsaha";

export const metadata: Metadata = { title: "Rencana usaha", description: "Hitung modal awal, untung, dan balik modal di hari sepi, biasa, dan ramai." };

export default function Halaman() {
  return (
    <Suspense fallback={<main><Header judul="Rencana Usaha" kembali="/mentor" /><Memuat /></main>}>
      <RencanaUsaha />
    </Suspense>
  );
}
