"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Smartphone, Share, X, BellRing } from "lucide-react";
import { bisaPasang, dengarPasang, iPhone, pasangSekarang, sudahTerpasang } from "@/lib/pasang";
import { bacaSetelan } from "@/lib/pengingat";

const LS_TUTUP = "ws_pasang_tutup";

/** Ajakan pasang app di layar utama HP; setelah terpasang, berganti jadi ajakan menyalakan pengingat. */
export function PasangApp() {
  const [mode, setMode] = useState<"pasang" | "ios" | "pengingat" | null>(null);
  useEffect(() => {
    const cek = () => {
      try {
        const tutup = Number(localStorage.getItem(LS_TUTUP) ?? 0);
        if (Date.now() - tutup < 14 * 86400_000) return setMode(null);
      } catch {}
      if (sudahTerpasang()) return setMode(bacaSetelan().aktif ? null : "pengingat");
      if (bisaPasang()) return setMode("pasang");
      setMode(iPhone() ? "ios" : null);
    };
    cek();
    return dengarPasang(cek);
  }, []);
  if (!mode) return null;
  const tutup = () => {
    try {
      localStorage.setItem(LS_TUTUP, String(Date.now()));
    } catch {}
    setMode(null);
  };
  return (
    <section aria-label="Pasang aplikasi" className="relative mt-4 flex items-start gap-3 rounded-[20px] bg-brand-100 p-4 pr-12">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white">{mode === "pengingat" ? <BellRing size={22} /> : <Smartphone size={22} />}</span>
      <div className="flex-1">
        {mode === "pengingat" ? (
          <>
            <p className="text-[15px] font-extrabold">Nyalakan pengingat</p>
            <p className="text-xs text-tinta/75">Diingatkan catat jualan tiap malam & pesanan yang diambil besok.</p>
            <Link href="/akun/pengingat" className="mt-2 inline-flex min-h-10 items-center rounded-full bg-brand-600 px-4 text-sm font-bold text-white">Atur pengingat</Link>
          </>
        ) : (
          <>
            <p className="text-[15px] font-extrabold">Pasang WarungSkill di HP</p>
            {mode === "ios" ? (
              <p className="text-xs text-tinta/75">Di Safari, ketuk <Share size={12} className="inline align-[-1px]" aria-label="Bagikan" /> lalu pilih <b>Tambah ke Layar Utama</b>. Buka seperti app biasa, tetap bisa dipakai saat sinyal hilang.</p>
            ) : (
              <>
                <p className="text-xs text-tinta/75">Buka sekali ketuk dari layar utama, lebih cepat, dan tetap bisa dipakai saat sinyal hilang.</p>
                <button type="button" onClick={() => pasangSekarang().then(() => setMode(sudahTerpasang() ? "pengingat" : null))} className="mt-2 inline-flex min-h-10 items-center rounded-full bg-brand-600 px-4 text-sm font-bold text-white">Pasang sekarang</button>
              </>
            )}
          </>
        )}
      </div>
      <button type="button" onClick={tutup} aria-label="Tutup" className="absolute top-2 right-2 grid size-10 place-items-center rounded-full text-tinta/65 active:bg-brand-200"><X size={18} /></button>
    </section>
  );
}
