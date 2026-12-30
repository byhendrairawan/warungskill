"use client";
import { Check, MessagesSquare, X } from "lucide-react";
import { useState } from "react";
import { Tombol } from "@/components/dasar";
import type { Kasus } from "@/data/studi-kasus";

/** Pembaca memutuskan dulu, baru melihat pembahasannya */
export function Keputusan({ k }: { k: Pick<Kasus, "slug" | "tanya" | "pilihan" | "bahas" | "pelajaran" | "terapkan"> }) {
  const [pilih, setPilih] = useState<number | null>(null);
  return (
    <>
      <section aria-labelledby="judul-tanya" className="mt-6">
        <h3 id="judul-tanya" className="text-lg font-extrabold">{k.tanya}</h3>
        {pilih === null && <p className="text-sm text-teks-2">Pilih dulu, pembahasannya muncul setelah itu.</p>}
        <ul className="mt-3 space-y-2" aria-live="polite">
          {k.pilihan.map((p, i) => {
            const terbuka = pilih !== null && (pilih === i || p.baik);
            const Tanda = p.baik ? Check : X;
            return (
              <li key={p.t} className={`rounded-2xl bg-white ring-1 ${pilih === i ? "ring-2 ring-brand-600" : "ring-garis"}`}>
                <button type="button" aria-pressed={pilih === i} onClick={() => setPilih(i)} className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left font-bold">
                  <span className="min-w-0 flex-1">{p.t}</span>
                  {terbuka && <Tanda size={20} strokeWidth={2.5} className={`shrink-0 ${p.baik ? "text-brand-700" : "text-teks-3"}`} aria-label={p.baik ? "Pilihan yang disarankan" : "Kurang tepat"} />}
                </button>
                {terbuka && <p className="px-4 pb-3.5 text-sm text-teks-2">{p.tanggapan}</p>}
              </li>
            );
          })}
        </ul>
      </section>
      {pilih !== null && (
        <section className="mt-6">
          <h3 className="text-lg font-extrabold">Pembahasan</h3>
          <div className="mt-2 space-y-3 text-base leading-relaxed">{k.bahas.map((b) => <p key={b}>{b}</p>)}</div>
          <h3 className="mt-5 text-lg font-extrabold">Yang bisa kamu pakai</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-base">{k.pelajaran.map((p) => <li key={p}>{p}</li>)}</ul>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Tombol href={k.terapkan.href}>{k.terapkan.t}</Tombol>
            <Tombol varian="kedua" ikon={MessagesSquare} href={`/alat/mentor?kasus=${k.slug}`}>Tanya mentor</Tombol>
          </div>
        </section>
      )}
    </>
  );
}
