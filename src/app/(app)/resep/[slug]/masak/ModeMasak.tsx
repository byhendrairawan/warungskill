"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Nav";
import type { Resep } from "@/data/kategori";
import { bahanDenganHarga, angka } from "@/lib/hitung";
import { ALAT_MAP } from "@/data/bahan";
import { sisaDetik } from "@/lib/resep-alat";
import { judulBagian } from "@/lib/takaran";
import { useAuth } from "@/components/AuthProvider";
import { Pause, Play, RotateCcw, ChevronLeft, ChevronRight, Timer as IkonTimer } from "lucide-react";

type Waktu = { sisa: number; selesai: number | null };

/** Bunyi "tit-tit-tit" tanpa berkas suara. AudioContext harus dibuat saat tombol ditekan, kalau tidak HP membisukannya. */
function useAlarm() {
  const ctx = useRef<AudioContext | null>(null);
  useEffect(() => {
    return () => {
      ctx.current?.close().catch(() => {});
    };
  }, []);
  const siapkan = () => {
    try {
      ctx.current ??= new AudioContext();
      if (ctx.current.state === "suspended") void ctx.current.resume();
    } catch {}
  };
  const bunyi = () => {
    try {
      navigator.vibrate?.([300, 150, 300, 150, 300]);
    } catch {}
    const c = ctx.current;
    if (!c) return;
    if (c.state === "suspended") void c.resume().catch(() => {});
    for (let n = 0; n < 6; n++) {
      const t = c.currentTime + n * 0.4;
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.27);
    }
  };
  return { siapkan, bunyi };
}

const jamMenit = (d: number) => `${String(Math.floor(d / 60)).padStart(2, "0")}:${String(d % 60).padStart(2, "0")}`;

function Timer({ menit, w, atur }: { menit: number; w: Waktu; atur: (w: Waktu) => void }) {
  const jalan = w.selesai !== null;
  const habis = w.sisa === 0;
  return (
    <div className={`mt-6 rounded-2xl p-5 text-center ${habis ? "bg-bahaya text-white" : "bg-kunyit-100"}`}>
      <p role="status" className="text-sm font-semibold">{habis ? "Waktu habis!" : jalan ? "Timer berjalan" : `Timer ${menit} menit`}</p>
      <p className="font-mono text-5xl font-extrabold tabular-nums">{jamMenit(w.sisa)}</p>
      <div className="mt-3 flex justify-center gap-3">
        {!habis && <button className="tombol" onClick={() => atur(jalan ? { ...w, selesai: null } : { ...w, selesai: Date.now() + w.sisa * 1000 })}>{jalan ? <><Pause size={18} aria-hidden />Jeda</> : <><Play size={18} aria-hidden />Mulai timer</>}</button>}
        {(habis || w.sisa < menit * 60) && <button className="tombol-2" onClick={() => atur({ sisa: menit * 60, selesai: null })}><RotateCcw size={18} aria-hidden />Ulang</button>}
      </div>
    </div>
  );
}

export default function ModeMasak({ r }: { r: Resep }) {
  const { harga } = useAuth();
  const [i, setLangkah] = useState(-1); // -1 = siapkan bahan
  const [sudah, setSudah] = useState<Set<number>>(new Set()); // bahan yang sudah disiapkan
  const atas = useRef<HTMLDivElement>(null);
  const setI = (n: number) => {
    setLangkah(n);
    window.scrollTo({ top: 0 });
    atas.current?.focus({ preventScroll: true }); // pembaca layar ikut pindah ke langkah baru
  };
  // Timer milik halaman, bukan milik langkah: merebus tetap berjalan sambil menyiapkan langkah berikutnya.
  // Yang disimpan adalah JAM SELESAI, bukan hitungan mundur: browser memperlambat atau menghentikan
  // interval saat layar mati, jadi hitungan "kurangi 1 tiap detik" akan tertinggal jauh.
  const [waktu, setWaktu] = useState<Record<number, Waktu>>({});
  const alarm = useAlarm();
  const bunyikan = useRef(alarm.bunyi);
  bunyikan.current = alarm.bunyi;
  const kini = useRef(waktu);
  kini.current = waktu;
  const adaJalan = Object.values(waktu).some((w) => w.selesai !== null);
  useEffect(() => {
    if (!adaJalan) return;
    const cek = () => {
      let habis = false;
      const baru = Object.fromEntries(Object.entries(kini.current).map(([n, w]) => {
        if (w.selesai === null) return [n, w];
        const sisa = sisaDetik(w.selesai, Date.now());
        if (sisa === 0) habis = true;
        return [n, { sisa, selesai: sisa ? w.selesai : null }];
      }));
      kini.current = baru;
      setWaktu(baru);
      if (habis) bunyikan.current();
    };
    const t = setInterval(cek, 500);
    document.addEventListener("visibilitychange", cek);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", cek);
    };
  }, [adaJalan]);
  const aturWaktu = (n: number, w: Waktu) => {
    if (w.selesai !== null) alarm.siapkan();
    setWaktu((d) => ({ ...d, [n]: w }));
  };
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

  const timerLain = Object.entries(waktu).map(([n, w]) => ({ n: Number(n), w })).filter(({ n, w }) => n !== i && (w.selesai !== null || w.sisa === 0));

  return (
    <main className="halaman-sempit flex min-h-[80dvh] flex-col">
      <Header judul={`Masak: ${r.nama}`} kembali={`/resep/${r.slug}`} />
      <div className="flex gap-1">
        {[-1, ...r.langkah.map((_, n) => n)].map((n) => (
          <div key={n} className={`h-1.5 flex-1 rounded-full ${n <= i ? "bg-brand-600" : "bg-black/10"}`} />
        ))}
      </div>
      {timerLain.map(({ n, w }) => (
        <button key={n} type="button" onClick={() => setI(n)} className={`mt-3 flex min-h-12 w-full items-center gap-2 rounded-2xl px-4 text-left text-sm font-bold ${w.sisa === 0 ? "bg-bahaya text-white" : "bg-kunyit-100"}`}>
          <IkonTimer size={18} aria-hidden className="shrink-0" />
          <span className="flex-1">{w.sisa === 0 ? `Waktu langkah ${n + 1} habis!` : `Timer langkah ${n + 1}`}</span>
          <span className="font-mono text-base tabular-nums">{jamMenit(w.sisa)}</span>
        </button>
      ))}
      <div ref={atas} tabIndex={-1} className="flex-1 pt-6 outline-none">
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
                      <input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={sudah.has(n)} onChange={() => setSudah((s) => { const b = new Set(s); if (!b.delete(n)) b.add(n); return b; })} />
                      <span className={`flex-1 ${sudah.has(n) ? "text-teks-3 line-through" : ""}`}>{b.nama}</span>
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
            {l.menit ? <Timer menit={l.menit} w={waktu[i] ?? { sisa: l.menit * 60, selesai: null }} atur={(w) => aturWaktu(i, w)} /> : null}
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
