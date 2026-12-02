"use client";

export default function Galat({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-6 text-center">
      <div>
        <p className="text-6xl">😵</p>
        <h1 className="mt-3 text-2xl font-extrabold">Ups, ada yang error</h1>
        <p className="mt-1 text-tinta/70">Coba muat ulang. Kalau masih terjadi, periksa koneksi internetmu.</p>
        <button onClick={reset} className="tombol mt-5">Coba lagi</button>
      </div>
    </main>
  );
}
