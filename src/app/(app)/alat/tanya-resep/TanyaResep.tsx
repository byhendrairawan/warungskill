"use client";
import { Header } from "@/components/Nav";
import { Chat } from "@/components/Chat";

export default function TanyaResep({ r }: { r: { slug: string; nama: string; satuan: string } | null }) {
  const slug = r?.slug ?? "";
  return (
    <main className="halaman-sempit">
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
