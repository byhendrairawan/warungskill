"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Nav";
import { Chat } from "@/components/Chat";
import { RESEP_MAP } from "@/data/resep";

function Isi() {
  const slug = useSearchParams().get("resep") ?? "";
  const r = RESEP_MAP[slug];
  return (
    <main>
      <Header judul={r ? `Tanya: ${r.nama}` : "Tanya Resep"} kembali={r ? `/resep/${r.slug}` : "/alat"} />
      <Chat
        mode="tanya-resep"
        ekstra={{ resep: slug }}
        sapaan={r ? `Mau tanya apa soal ${r.nama}? Aku bisa bantu ganti bahan, menekan modal, atau mengubah jumlah porsi.` : "Tanya apa saja soal resep: ganti bahan, kenapa adonan gagal, cara bikin lebih awet, atau ubah porsi."}
        saran={
          r
            ? [`Bahan apa yang bisa diganti biar modal ${r.nama} lebih murah?`, `Ubah resep ini jadi 50 ${r.satuan}`, "Cara supaya lebih awet untuk dijual?"]
            : ["Pengganti telur untuk bolu kukus?", "Kenapa cireng saya keras?", "Cara bikin risol tahan 2 hari?"]
        }
      />
    </main>
  );
}

export default function TanyaResep() {
  return <Suspense><Isi /></Suspense>;
}
