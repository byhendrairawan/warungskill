import type { Metadata } from "next";
import { SEMUA_KASUS } from "@/data/studi-latihan";
import JalurMentor from "./JalurMentor";

export const metadata: Metadata = { title: "Jalur Mentor", description: "Enam tahap membuka usaha kuliner, dari memilih menu sampai usahanya rapi." };

export default function Halaman() {
  return <JalurMentor kasus={Object.fromEntries(SEMUA_KASUS.map((k) => [k.slug, k.judul]))} />;
}
