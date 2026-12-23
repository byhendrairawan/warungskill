"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Nav";
import type { Resep } from "@/data/kategori";
import { bahanDenganHarga, angka } from "@/lib/hitung";
import { ALAT_MAP } from "@/data/bahan";
import { sisaDetik } from "@/lib/resep-alat";
import { judulBagian } from "@/lib/takaran";
import { useAuth } from "@/components/AuthProvider";
import { Pause, Play, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";

function Timer({ menit }: { menit: number }) {
  const [sisa, setSisa] = useState(menit * 60);
  // Yang disimpan adalah JAM SELESAI, bukan hitungan mundur: browser memperlambat atau menghentikan
  // interval saat layar mati, jadi hitungan "kurangi 1 tiap detik" akan tertinggal jauh.
  const [selesai, setSelesai] = useState<number | null>(null);
  const jalan = selesai !== null;
  useEffect(() => {
    setSisa(menit * 60);
    setSelesai(null);
  }, [menit]);
  useEffect(() => {
    if (selesai === null) return;
    const cek = () => {
      const s = sisaDetik(selesai, Date.now());
      setSisa(s);
      if (s > 0) return;
      setSelesai(null);
      try {
        navigator.vibrate?.([300, 150, 300]);
      } catch {}
    };
    const t = setInterval(cek, 500);
    document.addEventListener("visibilitychange", cek);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", cek);
    };
  }, [selesai]);
  const mulaiJeda = () => setSelesai(jalan ? null : Date.now() + (sisa || menit * 60) * 1000);
  const mm = String(Math.floor(sisa / 60)).padStart(2, "0");
  const ss = String(sisa % 60).padStart(2, "0");
  return (
    <div className={`mt-6 rounded-2xl p-5 text-center ${sisa === 0 ? "bg-bahaya text-white" : "bg-kunyit-100"}`}>
      <p role="status" className="text-sm font-semibold">{sisa === 0 ? "Waktu habis!" : "Timer"}</p>
      <p className="font-mono text-5xl font-extrabold tabular-nums">{mm}:{ss}</p>
      <div className="mt-3 flex justify-center gap-3">
        <button className="tombol" onClick={mulaiJeda}>{jalan ? <><Pause size={18} />Jeda</> : <><Play size={18} />Mulai</>}</button>
        <button className="tombol-2" onClick={() => { setSisa(menit * 60); setSelesai(null); }}><RotateCcw size={18} />Ulang</button>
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
    let batal = false;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } };
    // Kunci layar dilepas browser setiap kali app ditinggalkan, jadi diminta lagi saat kembali
    const minta = () => {
      if (document.visibilityState !== "visible") return;
      nav.wakeLock?.request("screen").then((l) => {
        if (batal) l.release().catch(() => {});
        else lock = l;
      }).catch(() => {});
    };
    minta();
    document.addEventListener("visibilitychange", minta);
    return () => {
      batal = true;
      document.removeEventListener("visibilitychange", minta);
      lock?.release().catch(() => {});
    };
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
                    <label className="kartu flex min-h-11 items-center gap-3 p-3">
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
      <div className="sticky bottom-[92px] -mx-4 lg:bottom-4 mt-6 grid grid-cols-2 gap-3 bg-krem px-4 py-2 after:absolute after:inset-x-0 after:top-full after:h-24 after:bg-krem lg:after:hidden">
        <button className="tombol-2" disabled={i === -1} onClick={() => setI(i - 1)}><ChevronLeft size={18} />Sebelumnya</button>
        {i < total - 1 ? (
          <button className="tombol" onClick={() => setI(i + 1)}>{i === -1 ? "Mulai masak" : "Berikutnya"}<ChevronRight size={18} /></button>
        ) : (
          <Link className="tombol" href={`/resep/${r.slug}`}>Selesai</Link>
        )}
      </div>
    </main>
  );
}
