"use client";
import { denganKatalog } from "@/components/DenganKatalog";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { FotoResep } from "@/components/ui";
import type { ResepKartu } from "@/data/kategori";
import { ALAT } from "@/data/bahan";
import { rupiah, angka } from "@/lib/hitung";
import { ideDariModal } from "@/lib/ide-usaha";
import { Lightbulb, Sparkles, Wallet } from "lucide-react";

const MODAL = [300000, 500000, 1000000, 2000000];
const ALAT_UMUM = ["kompor", "tabung-gas", "wajan", "panci", "baskom", "spatula", "saringan", "teflon"];

function IdeUsaha({ resep }: { resep: ResepKartu[] }) {
  const { harga } = useAuth();
  const [modal, setModal] = useState(500000);
  const [punya, setPunya] = useState<Set<string>>(new Set(ALAT_UMUM));
  const [masak, setMasak] = useState(1);
  const [halal, setHalal] = useState(true);
  const ide = useMemo(() => ideDariModal(resep, { modal, punyaAlat: punya, masakPerHari: masak, tanpaNonHalal: halal }, harga), [resep, modal, punya, masak, halal, harga]);
  const toggle = (k: string) => {
    const s = new Set(punya);
    if (s.has(k)) s.delete(k);
    else s.add(k);
    setPunya(s);
  };

  return (
    <main>
      <Header judul="Ide Usaha dari Modal" kembali="/alat" />
      <section className="kartu p-4">
        <label htmlFor="iu-modal" className="label">Modal yang kamu punya</label>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-tinta/65">Rp</span>
          <input id="iu-modal" type="number" inputMode="numeric" className="input pl-11 text-xl font-extrabold" value={modal || ""} onChange={(e) => setModal(Number(e.target.value))} />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {MODAL.map((m) => <button key={m} type="button" aria-pressed={modal === m} onClick={() => setModal(m)} className={`chip min-h-10 text-xs ${modal === m ? "chip-aktif" : "bg-kertas shadow-none"}`}>{rupiah(m)}</button>)}
        </div>
        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="text-sm font-semibold">Masak berapa kali sehari?</span>
          <div className="flex gap-1">{[1, 2, 3].map((n) => <button key={n} type="button" aria-pressed={masak === n} onClick={() => setMasak(n)} className={`grid size-10 place-items-center rounded-full text-sm font-bold ${masak === n ? "bg-brand-600 text-white" : "bg-kertas"}`}>{n}x</button>)}</div>
        </div>
        <label className="mt-2 flex min-h-11 items-center justify-between gap-2 text-sm font-semibold">Hanya menu halal<input type="checkbox" className="size-5 accent-brand-600" checked={halal} onChange={(e) => setHalal(e.target.checked)} /></label>
        <details className="mt-1">
          <summary className="min-h-10 cursor-pointer py-2 text-sm font-bold text-brand-700">Alat yang sudah kamu punya ({punya.size})</summary>
          <div className="flex flex-wrap gap-1.5">
            {ALAT.map((a) => <button key={a.key} type="button" aria-pressed={punya.has(a.key)} onClick={() => toggle(a.key)} className={`chip min-h-10 text-xs ${punya.has(a.key) ? "chip-aktif" : "bg-kertas shadow-none"}`}>{a.nama}</button>)}
          </div>
          <p className="mt-1 text-xs text-tinta/65">Alat yang belum dicentang ikut dihitung ke modal awal.</p>
        </details>
      </section>

      <section aria-live="polite" className="mt-5">
        {ide.length === 0 ? (
          <div className="kartu flex flex-col items-center gap-2 p-6 text-center">
            <Wallet size={30} className="text-brand-700" aria-hidden />
            <p className="text-sm text-tinta/75">Belum ada menu yang muat di modal {rupiah(modal)}. Coba naikkan modal atau centang alat yang sudah kamu punya.</p>
          </div>
        ) : (
          <>
            <h2 className="flex items-center gap-2 text-lg font-extrabold"><Lightbulb size={20} className="text-brand-700" />{ide.length} ide paling cepat balik modal</h2>
            <ol className="mt-2 space-y-3">
              {ide.map((x, i) => (
                <li key={x.r.slug} className="kartu overflow-hidden">
                  <Link href={`/resep/${x.r.slug}`} className="kartu-tekan flex gap-3 p-3">
                    <span className="relative shrink-0">
                      <FotoResep r={x.r} className="size-20 rounded-2xl" />
                      <span className="absolute -top-1.5 -left-1.5 grid size-7 place-items-center rounded-full bg-brand-900 text-xs font-extrabold text-white">{i + 1}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 font-bold leading-snug">{x.r.nama}</span>
                      <span className="mt-0.5 block text-xs text-tinta/70">Modal mulai {rupiah(x.modalMulai)} · {x.r.kesulitan}</span>
                      <span className="mt-1 block text-sm"><b className="text-untung">±{rupiah(x.untungHarian)}/hari</b> <span className="text-xs text-tinta/65">({angka(x.r.hasil * masak)} {x.r.satuan} laku)</span></span>
                    </span>
                  </Link>
                  <div className="grid grid-cols-3 border-t border-garis text-center text-xs">
                    <span className="py-2"><span className="block text-tinta/65">Balik modal</span><b>{x.balikModalHari} hari</b></span>
                    <span className="border-x border-garis py-2"><span className="block text-tinta/65">Untung/bulan</span><b>{rupiah(x.untungBulanan)}</b></span>
                    <span className="py-2"><span className="block text-tinta/65">Margin</span><b>{angka(x.margin)}%</b></span>
                  </div>
                  {x.alatBeli.length > 0 && <p className="border-t border-garis px-3 py-2 text-xs text-tinta/70">Perlu beli: {x.alatBeli.map((a) => `${a.nama} (${rupiah(a.harga)})`).join(", ")}</p>}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
      <p className="mt-4 text-xs text-tinta/65">Perkiraan bila semua porsi laku dan dijual 26 hari sebulan, memakai harga bahan di akunmu. Mulailah dari jumlah kecil, lalu naikkan setelah tahu berapa yang benar-benar laku.</p>
      <Link href={`/alat/mentor`} className="tombol-2 mt-4 w-full"><Sparkles size={18} />Diskusikan pilihanmu dengan Mentor AI</Link>
    </main>
  );
}

export default denganKatalog(IdeUsaha, "Ide Usaha dari Modal", "/alat");
