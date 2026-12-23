"use client";
import { useEffect, useRef, useState } from "react";
import { Header } from "@/components/Nav";
import type { Resep } from "@/data/kategori";
import { bahanDenganHarga, angka } from "@/lib/hitung";
import { ALAT_MAP } from "@/data/bahan";
import { judulBagian } from "@/lib/takaran";
import { useAuth } from "@/components/AuthProvider";
import { Pause, Play, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";

function Timer({ menit }: { menit: number }) {
  const [sisa, setSisa] = useState(menit * 60);
  const [jalan, setJalan] = useState(false);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    setSisa(menit * 60);
    setJalan(false);
  }, [menit]);
  useEffect(() => {
    if (!jalan) return;
    ref.current = setInterval(() => {
      setSisa((s) => {
        if (s <= 1) {
          setJalan(false);
          try {
            navigator.vibrate?.([300, 150, 300]);
          } catch {}
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => {
      if (ref.current) clearInterval(ref.current);
    };
  }, [jalan]);
  const mm = String(Math.floor(sisa / 60)).padStart(2, "0");
  const ss = String(sisa % 60).padStart(2, "0");
  return (
    <div className={`mt-6 rounded-2xl p-5 text-center ${sisa === 0 ? "bg-cabai-500 text-white" : "bg-kunyit-100"}`}>
      <p className="text-sm font-semibold">{sisa === 0 ? "Waktu habis!" : "Timer"}</p>
      <p className="font-mono text-5xl font-extrabold tabular-nums">{mm}:{ss}</p>
      <div className="mt-3 flex justify-center gap-3">
        <button className="tombol" onClick={() => setJalan(!jalan)}>{jalan ? <><Pause size={18} />Jeda</> : <><Play size={18} />Mulai</>}</button>
        <button className="tombol-2" onClick={() => { setSisa(menit * 60); setJalan(false); }}><RotateCcw size={18} />Ulang</button>
      </div>
    </div>
  );
}

export default function ModeMasak({ r }: { r: Resep }) {
  const { harga } = useAuth();
  const [i, setI] = useState(-1); // -1 = siapkan bahan
  useEffect(() => {
    // Layar tetap menyala saat memasak
    let lock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => { lock?.release().catch(() => {}); };
  }, []);
  if (!r) return null;
  const total = r.langkah.length;
  const l = r.langkah[i];
  // Takaran per bagian lebih berguna saat memasak. Kalau resepnya tidak punya, pakai daftar belanja.
  const siapkan: { nama: string; jumlah?: string; judul?: boolean }[] = r.bahanAsli?.length
    ? r.bahanAsli.map((b) => (judulBagian(b) ? { nama: b.replace(/:$/, ""), judul: true } : { nama: b }))
    : r.bahan.flatMap(([k, q]) => {
        const b = bahanDenganHarga(k, harga);
        return b ? [{ nama: b.nama, jumlah: `${angka(q)} ${b.satuan}` }] : [];
      });

  return (
    <main className="flex min-h-[80dvh] flex-col">
      <Header judul={`Masak: ${r.nama}`} kembali={`/resep/${r.slug}`} />
      <div className="flex gap-1">
        {[-1, ...r.langkah.map((_, n) => n)].map((n) => (
          <div key={n} className={`h-1.5 flex-1 rounded-full ${n <= i ? "bg-brand-600" : "bg-black/10"}`} />
        ))}
      </div>
      <div className="flex-1 pt-6">
        {i === -1 ? (
          <>
            <p className="text-sm font-bold text-brand-600">Siapkan dulu</p>
            <h2 className="text-2xl font-extrabold">Bahan untuk {r.hasil} {r.satuan}</h2>
            <ul className="mt-4 space-y-2">
              {siapkan.map((b, n) =>
                b.judul ? (
                  <li key={n} className="pt-3 font-bold text-teks-2">{b.nama}</li>
                ) : (
                  <li key={n}>
                    <label className="kartu flex items-center gap-3 p-3">
                      <input type="checkbox" className="size-5 shrink-0 accent-brand-600" />
                      <span className="flex-1">{b.nama}</span>
                      {b.jumlah && <b>{b.jumlah}</b>}
                    </label>
                  </li>
                ),
              )}
            </ul>
            <h2 className="mt-5 font-bold">Alat</h2>
            <p className="mt-1">{r.alat.flatMap((k) => ALAT_MAP[k]?.nama ?? []).join(", ")}</p>
          </>
        ) : (
          <>
            <p className="text-sm font-bold text-brand-600">Langkah {i + 1} dari {total}</p>
            <p className="mt-2 text-2xl font-semibold leading-snug">{l.t}</p>
            {l.menit ? <Timer menit={l.menit} /> : null}
          </>
        )}
      </div>
      <div className="sticky bottom-[92px] -mx-4 mt-6 grid grid-cols-2 gap-3 bg-krem/95 px-4 py-2 backdrop-blur">
        <button className="tombol-2" disabled={i === -1} onClick={() => setI(i - 1)}><ChevronLeft size={18} />Sebelumnya</button>
        {i < total - 1 ? (
          <button className="tombol" onClick={() => setI(i + 1)}>{i === -1 ? "Mulai masak" : "Berikutnya"}<ChevronRight size={18} /></button>
        ) : (
          <a className="tombol" href={`/resep/${r.slug}`}>Selesai</a>
        )}
      </div>
    </main>
  );
}
