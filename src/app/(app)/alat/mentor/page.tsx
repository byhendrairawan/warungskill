import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/Nav";
import { Memuat } from "@/components/ui";
import { SEMUA_KASUS } from "@/data/studi-latihan";
import TanyaMentor from "./TanyaMentor";

export const metadata: Metadata = { title: "Tanya Mentor", description: "Tanya soal usahamu. Jawabannya memakai rencana dan catatan jualanmu." };

export default function Halaman() {
  return (
    <Suspense fallback={<main className="halaman-sempit"><Header judul="Tanya Mentor" kembali="/mentor" /><Memuat /></main>}>
      <TanyaMentor kasus={Object.fromEntries(SEMUA_KASUS.map((k) => [k.slug, { judul: k.judul, isi: `${k.ringkas} Pelajaran: ${k.pelajaran.join(" ")}` }]))} />
    </Suspense>
  );
}
