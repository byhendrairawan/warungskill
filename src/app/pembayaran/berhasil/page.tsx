// Halaman tujuan setelah bayar di Scalev ("Post-payment redirect URL").
// Hanya navigasi: akses TIDAK diberikan dari halaman ini, melainkan dari webhook pembayaran.
import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { WA_ADMIN } from "@/lib/lisensi";

export const metadata: Metadata = { title: "Pembayaran diterima · WarungSkill", robots: { index: false } };

export default function PembayaranBerhasil() {
  const wa = WA_ADMIN ? `https://wa.me/${WA_ADMIN}?text=${encodeURIComponent("Halo admin WarungSkill, saya sudah bayar. Mohon kirim link aktivasi akun. Email saya: ")}` : null;
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-4 py-10">
      <div className="kartu flex w-full flex-col items-center gap-3 p-6 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-untung-50 text-untung"><CheckCircle2 size={34} /></span>
        <h1 className="text-2xl font-extrabold">Terima kasih, pembayaran diterima!</h1>
        <p className="text-sm text-tinta/75">
          Akses WarungSkill sedang disiapkan untuk email yang kamu isi saat checkout. Dalam beberapa menit kamu akan menerima
          <b> link untuk membuat kata sandi</b> lewat email atau WhatsApp.
        </p>
        <ol className="w-full space-y-2 rounded-2xl bg-brand-50 p-4 text-left text-sm">
          <li><b>1.</b> Buka link aktivasi, lalu buat kata sandimu sendiri.</li>
          <li><b>2.</b> Masuk dengan email + kata sandi itu, di HP maupun laptop.</li>
          <li><b>3.</b> Pasang app ke layar utama supaya mudah dibuka.</li>
        </ol>
        <Link href="/masuk?mode=aktifkan" className="tombol w-full">Belum dapat link? Kirim ulang ke email</Link>
        {wa && <a href={wa} target="_blank" rel="noopener" className="tombol-2 w-full"><MessageCircle size={18} /> Hubungi admin lewat WA</a>}
        <p className="text-xs text-tinta/65">Cek juga folder Spam/Promosi di email.</p>
      </div>
    </main>
  );
}
