"use client";
import { useState } from "react";
import { rupiah } from "@/lib/hitung";
import type { TitikHari } from "@/lib/keuangan";

/** Batas atas sumbu: angka bulat terdekat di atas nilai terbesar, supaya batang mengisi grafik (pure) */
export function batasSumbu(maks: number) {
  if (maks <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(maks));
  return ([1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((k) => k * p >= maks) ?? 10) * p;
}
const singkat = (n: number) => (n >= 1e9 ? `${+(n / 1e9).toFixed(1)} M` : n >= 1e6 ? `${+(n / 1e6).toFixed(1)} jt` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)} rb` : String(n)).replace(".", ",");

/**
 * Uang masuk per hari dalam sebulan. Satu warna karena hanya satu ukuran.
 * Geser jari, arahkan tetikus, atau pakai panah kiri/kanan untuk membaca angka tiap tanggal.
 */
export function GrafikHarian({ data, judul }: { data: TitikHari[]; judul: string }) {
  const terbaik = data.reduce((b, x, i) => (x.omzet > data[b].omzet ? i : b), 0);
  const [dipilih, setDipilih] = useState<number | null>(null);
  const i = Math.min(dipilih ?? terbaik, data.length - 1);
  const x = data[i];
  const atas = batasSumbu(data[terbaik].omzet);
  const label = (t: string) => new Date(`${t}T00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" });
  const dariPosisi = (e: React.PointerEvent<HTMLDivElement>) => {
    const k = e.currentTarget.getBoundingClientRect();
    setDipilih(Math.min(data.length - 1, Math.max(0, Math.floor(((e.clientX - k.left) / k.width) * data.length))));
  };
  return (
    <section aria-label={judul} className="kartu p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="text-base font-bold">{judul}</h3>
        <p className="text-caption text-teks-2">{dipilih === null ? "Hari terbaik: " : ""}{label(x.tanggal)}</p>
      </div>
      <p className="mt-0.5 text-sm text-teks-2"><b className="text-lg text-tinta tabular-nums">{rupiah(x.omzet)}</b> · {x.untung < 0 ? "rugi" : "untung"} {rupiah(Math.abs(x.untung))}</p>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-x-2">
        <div
          role="slider"
          tabIndex={0}
          aria-label={`${judul}, pilih tanggal`}
          aria-valuemin={1}
          aria-valuemax={data.length}
          aria-valuenow={i + 1}
          aria-valuetext={`${label(x.tanggal)}, uang masuk ${rupiah(x.omzet)}, ${x.untung < 0 ? "rugi" : "untung"} ${rupiah(Math.abs(x.untung))}`}
          onPointerDown={dariPosisi}
          onPointerMove={dariPosisi}
          onKeyDown={(e) => {
            const ke = { ArrowLeft: i - 1, ArrowDown: i - 1, ArrowRight: i + 1, ArrowUp: i + 1, Home: 0, End: data.length - 1 }[e.key];
            if (ke === undefined) return;
            e.preventDefault();
            setDipilih(Math.min(data.length - 1, Math.max(0, ke)));
          }}
          className="flex h-32 cursor-pointer touch-pan-y items-end border-y border-garis outline-offset-4 focus-visible:outline-2 focus-visible:outline-brand-500"
          style={{ backgroundImage: "linear-gradient(var(--color-garis), var(--color-garis))", backgroundSize: "100% 1px", backgroundPosition: "0 50%", backgroundRepeat: "no-repeat" }}
        >
          {data.map((h, n) => (
            <span key={h.tanggal} aria-hidden className="flex h-full flex-1 items-end px-px">
              <span className={`mx-auto w-full max-w-4 rounded-t-[4px] ${n === i ? "bg-brand-600" : "bg-brand-200"}`} style={{ height: h.omzet > 0 ? `max(2px, ${(h.omzet / atas) * 100}%)` : 0 }} />
            </span>
          ))}
        </div>
        <div aria-hidden className="relative h-32 w-10 whitespace-nowrap text-caption text-teks-3 tabular-nums">
          <span className="block -translate-y-1/2">{singkat(atas)}</span>
          <span className="absolute top-1/2 -translate-y-1/2">{singkat(atas / 2)}</span>
          <span className="absolute bottom-0 translate-y-1/2">0</span>
        </div>
        <div aria-hidden className="mt-1.5 flex text-caption text-teks-3">
          {data.map((h, n) => <span key={h.tanggal} className="flex w-0 flex-1 justify-center">{n === 0 || (n + 1) % 5 === 0 && n + 1 <= data.length ? n + 1 : ""}</span>)}
        </div>
      </div>
    </section>
  );
}
