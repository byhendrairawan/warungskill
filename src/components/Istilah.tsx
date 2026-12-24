"use client";
import { useState } from "react";
import { CircleHelp } from "lucide-react";
import { LembarBawah } from "@/components/ui";
import { ISTILAH, type KunciIstilah } from "@/data/istilah";

/** Tautan kecil "Arti istilah" untuk pemula: membuka penjelasan istilah yang dipakai di halaman ini saja. */
export function Istilah({ kata, className = "" }: { kata: KunciIstilah[]; className?: string }) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setBuka(true)} className={`-mx-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-brand-700 active:bg-brand-50 ${className}`}>
        <CircleHelp size={18} aria-hidden className="shrink-0" />Arti istilah
      </button>
      <LembarBawah buka={buka} tutup={() => setBuka(false)} judul="Arti istilah">
        <dl className="mt-1 divide-y divide-garis">
          {kata.map((k) => {
            const x: { t: string; isi: string; contoh?: string } = ISTILAH[k];
            return (
              <div key={k} className="py-3">
                <dt className="font-bold">{x.t}</dt>
                <dd className="mt-0.5 text-sm text-teks-2">{x.isi}</dd>
                {x.contoh && <dd className="mt-1.5 rounded-xl bg-kertas px-3 py-2 text-sm">Contoh: {x.contoh}</dd>}
              </div>
            );
          })}
        </dl>
      </LembarBawah>
    </>
  );
}
