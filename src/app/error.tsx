"use client";
import { useEffect, useState } from "react";
import { CloudOff } from "lucide-react";
import { laporGalat } from "@/lib/lapor";

export default function Galat({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [kode, setKode] = useState("");
  useEffect(() => {
    setKode(laporGalat(error, "halaman") || error.digest?.slice(0, 10) || "");
  }, [error]);
  // Galat dari server (punya digest): reset() hanya menggambar ulang hasil yang sama, jadi halamannya harus diminta lagi
  const ulang = () => (error.digest ? window.location.reload() : reset());
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-6 text-center">
      <div>
        <CloudOff size={48} strokeWidth={1.5} className="mx-auto text-brand-700" aria-hidden />
        <h1 className="mt-3 text-2xl font-bold">Ups, ada yang error</h1>
        <p className="mt-1 text-teks-2">Coba muat ulang. Kalau masih terjadi, periksa koneksi internetmu.</p>
        {kode && <p className="mt-3 text-xs text-teks-3">Kode error: <b className="font-mono tracking-wider">{kode}</b> (sudah otomatis dilaporkan)</p>}
        <button onClick={ulang} className="tombol mt-5">Coba lagi</button>
      </div>
    </main>
  );
}
