import { SearchX } from "lucide-react";
import Link from "next/link";

export default function TidakDitemukan() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-6 text-center">
      <div>
        <SearchX size={48} strokeWidth={1.5} className="mx-auto text-brand-700" aria-hidden />
        <h1 className="mt-3 text-2xl font-bold">Halaman tidak ditemukan</h1>
        <p className="mt-1 text-tinta/70">Mungkin link-nya salah atau tokonya sedang tutup.</p>
        <Link href="/" className="tombol mt-5">Ke beranda WarungSkill</Link>
      </div>
    </main>
  );
}
