"use client";
import Link from "next/link";
import { useState } from "react";
import { useChecklist } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { IZIN, SEMUA_LANGKAH_IZIN } from "@/data/izin";
import { Check, ChevronDown, ExternalLink, FileBadge, Sticker, ShieldCheck } from "lucide-react";

export default function PanduanIzin() {
  const { data: cek, toggle } = useChecklist();
  const [buka, setBuka] = useState<string | null>("nib");
  const selesai = SEMUA_LANGKAH_IZIN.filter((k) => cek[k]).length;
  return (
    <main>
      <Header judul="Panduan Izin Usaha" kembali="/alat" />
      <section className="flex items-center gap-3.5 rounded-2xl bg-brand-100 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white"><FileBadge size={22} /></span>
        <div className="flex-1 text-sm leading-snug">
          <p className="text-base font-extrabold">Urutannya: NIB → PIRT → Halal</p>
          Ketiganya bisa diurus sendiri secara online & gratis. Tandai langkah yang sudah selesai.
        </div>
      </section>
      <div role="progressbar" aria-label="Kemajuan izin usaha" aria-valuemin={0} aria-valuemax={SEMUA_LANGKAH_IZIN.length} aria-valuenow={selesai} className="mt-3 flex gap-1">
        {SEMUA_LANGKAH_IZIN.map((k) => <span key={k} className={`h-1.5 flex-1 rounded-full ${cek[k] ? "bg-brand-600" : "bg-garis"}`} />)}
      </div>
      <p className="mt-1 text-right text-caption font-semibold text-teks-2">{selesai} dari {SEMUA_LANGKAH_IZIN.length} langkah</p>

      <div className="mt-3 space-y-3">
        {IZIN.map((iz, n) => {
          const terbuka = buka === iz.k;
          const beres = iz.langkah.every((l) => cek[l.k]);
          return (
            <section key={iz.k} className="kartu overflow-hidden">
              <button type="button" aria-expanded={terbuka} onClick={() => setBuka(terbuka ? null : iz.k)} className="flex w-full items-center gap-3 p-4 text-left">
                <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold ${beres ? "bg-sukses text-white" : "bg-brand-100 text-brand-700"}`}>{beres ? <Check size={18} /> : n + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold leading-snug">{iz.judul}</span>
                  <span className="block text-caption text-teks-2">{iz.biaya.split(".")[0]} · {iz.untuk}</span>
                </span>
                <ChevronDown size={18} className={`shrink-0 transition ${terbuka ? "rotate-180" : ""}`} />
              </button>
              {terbuka && (
                <div className="border-t border-garis px-4 pt-3 pb-4">
                  <p className="text-sm text-teks-2">{iz.singkat}</p>
                  <h3 className="mt-3 text-sm font-bold">Siapkan</h3>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">{iz.syarat.map((s) => <li key={s}>{s}</li>)}</ul>
                  <h3 className="mt-3 text-sm font-bold">Langkah</h3>
                  <ol className="mt-1 space-y-1">
                    {iz.langkah.map((l) => (
                      <li key={l.k} className="flex items-start gap-1">
                        <button type="button" onClick={() => toggle(l.k)} aria-pressed={!!cek[l.k]} aria-label={`${cek[l.k] ? "Batalkan tanda selesai" : "Tandai selesai"}: ${l.t}`} className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full active:bg-kertas">
                          <span className={`grid size-6 place-items-center rounded-full ${cek[l.k] ? "bg-brand-600 text-white" : "ring-[1.5px] ring-tinta/30"}`}>{cek[l.k] && <Check size={14} strokeWidth={3} />}</span>
                        </button>
                        <span className="pt-2.5 text-sm">
                          <b className={cek[l.k] ? "text-teks-3 line-through" : ""}>{l.t}</b>
                          <span className="mt-0.5 block text-teks-2">{l.d}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                  {iz.catatan?.map((c) => <p key={c} className="mt-2 rounded-xl bg-peringatan-50 px-3 py-2 text-caption">{c}</p>)}
                  <p className="mt-2 text-caption text-teks-2">Biaya: {iz.biaya}</p>
                  <a href={iz.situs.url} target="_blank" rel="noreferrer" className="tombol-2 mt-3 w-full text-sm"><ExternalLink size={16} />Buka {iz.situs.label}</a>
                  {iz.k === "pirt" && <Link href="/alat/label" className="mt-2 flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-700"><Sticker size={16} />Buat rancangan label kemasan</Link>}
                  {iz.k === "halal" && <Link href="/alat/halal" className="mt-2 flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-700"><ShieldCheck size={16} />Cek bahan dengan Asisten Halal</Link>}
                </div>
              )}
            </section>
          );
        })}
      </div>
      <p className="mt-5 text-caption text-teks-3">Diperbarui Desember 2026 dari OSS, BPOM (PerBPOM 4/2024), dan BPJPH (SEHATI 2026). Aturan bisa berubah, selalu cek situs resmi sebelum mengajukan. Ini panduan umum, bukan nasihat hukum.</p>
    </main>
  );
}
