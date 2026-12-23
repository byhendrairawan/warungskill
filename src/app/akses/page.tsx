// "Sudah bayar? Ambil akses": untuk pembeli yang menutup atau kehilangan halaman setelah bayar.
// Link buat kata sandi hanya muncul dengan bukti pembelian (kode di browser atau link pesanan).
// Yang hanya tahu email pembeli tidak pernah melihat link: link itu dikirim ke kotak masuk pemilik email.
import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { Logo } from "@/components/Logo";
import { WA_ADMIN } from "@/lib/lisensi";
import { AmbilAkses } from "./AmbilAkses";

export const metadata: Metadata = { title: "Ambil akses · WarungSkill", robots: { index: false } };

export default function HalamanAkses() {
  const wa = WA_ADMIN ? `https://wa.me/${WA_ADMIN}?text=${encodeURIComponent("Halo admin WarungSkill, saya sudah bayar tapi belum bisa masuk. Mohon kirim link akses. Email saya: ")}` : null;
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-4 py-10">
      <div className="w-full space-y-4">
        <div className="flex justify-center"><Logo size={44} /></div>
        <div className="kartu space-y-4 p-5">
          <h1 className="text-center text-2xl font-extrabold">Sudah bayar? Ambil aksesmu</h1>
          <AmbilAkses />
        </div>
        {wa && <a href={wa} target="_blank" rel="noopener" className="tombol-2 w-full"><MessageCircle size={18} /> Minta link akses ke admin</a>}
      </div>
    </main>
  );
}
