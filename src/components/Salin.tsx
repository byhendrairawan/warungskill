"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useToast } from "@/components/Umpan";
import { salinTeks } from "@/lib/salin";

export const GAGAL_SALIN = "Tidak bisa menyalin otomatis. Tekan lama teksnya untuk menyalin.";

/** Tombol ikon "Salin" 44px. Berubah jadi centang hanya bila teksnya benar-benar tersalin. */
export function TombolSalin({ teks, label = "Salin", className = "" }: { teks: string; label?: string; className?: string }) {
  const toast = useToast();
  const [ok, setOk] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    return () => clearTimeout(t.current);
  }, []);
  const salin = async () => {
    if (!(await salinTeks(teks))) return toast(GAGAL_SALIN, { jenis: "galat" });
    setOk(true);
    clearTimeout(t.current);
    t.current = setTimeout(() => setOk(false), 1500);
  };
  return (
    <button type="button" aria-label={ok ? "Tersalin" : label} onClick={salin} className={`grid size-11 shrink-0 place-items-center rounded-full text-teks-3 hover:bg-black/5 active:bg-kertas ${className}`}>
      {ok ? <Check size={18} className="text-sukses" /> : <Copy size={18} />}
    </button>
  );
}
