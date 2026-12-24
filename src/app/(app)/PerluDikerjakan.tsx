"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { IkonBukuKasbon, IkonNotaPesanan, IkonToples } from "@/components/ikon";
import { useAuth } from "@/components/AuthProvider";
import { tabelBelumAda } from "@/components/TabJualan";
import { ambil } from "@/lib/db";
import { galatJaringan } from "@/lib/antrean";
import { ingat, simpanIngatan } from "@/lib/ingat";
import { laporGalat } from "@/lib/lapor";
import { tglLokal } from "@/lib/menu";
import type { Pesanan } from "@/lib/pesanan";
import type { Stok } from "@/lib/stok";
import { hitungTugas, type Tugas } from "@/lib/tugas";

const IKON: Record<Tugas["k"], LucideIcon> = { pesanan: IkonNotaPesanan, stok: IkonToples, piutang: IkonBukuKasbon };

/** Hal yang menunggu hari ini: pesanan yang harus siap, bahan hampir habis, tagihan. Tidak tampil bila tidak ada. */
export function PerluDikerjakan() {
  const { user } = useAuth();
  const uid = user?.id;
  const [d, setD] = useState<Tugas[]>(() => ingat<Tugas[]>(uid, "tugas") ?? []);
  useEffect(() => {
    if (!uid) return;
    let batal = false;
    let gagal = false;
    const lewati = (e: unknown) => {
      if (!tabelBelumAda(e as { code?: string })) gagal = true;
      if (!tabelBelumAda(e as { code?: string }) && !galatJaringan(e)) laporGalat(e, "beranda:tugas");
      return null;
    };
    Promise.all([
      ambil((sb) => sb.from("pesanan").select("ambil_tgl,status,total,dibayar").neq("status", "batal").or(`status.eq.baru,ambil_tgl.gte.${tglLokal(new Date(Date.now() - 365 * 864e5))}`).order("ambil_tgl", { ascending: false }).limit(1000)).catch(lewati),
      ambil((sb) => sb.from("stok_bahan").select("nama,jumlah,batas").limit(1000)).catch(lewati),
    ]).then(([p, s]) => {
      if (batal || gagal) return; // jangan mengganti daftar dengan data yang tidak lengkap
      const t = hitungTugas((p ?? []) as Pesanan[], (s ?? []) as Stok[], tglLokal());
      setD(t);
      simpanIngatan(uid, "tugas", t);
    });
    return () => {
      batal = true;
    };
  }, [uid]);
  if (!d.length) return null;
  return (
    <section aria-labelledby="judul-tugas" className="mt-4">
      <h2 id="judul-tugas" className="text-lg font-extrabold">Perlu dikerjakan</h2>
      <ul className="kartu mt-2 divide-y divide-garis overflow-hidden">
        {d.map((t) => {
          const Ikon = IKON[t.k];
          return (
            <li key={t.k}>
              <Link href={t.href} className="flex min-h-14 items-center gap-3 px-4 py-2 active:bg-kertas">
                <Ikon size={26} strokeWidth={1.9} aria-hidden className={`shrink-0 ${t.mendesak ? "text-bahaya" : "text-brand-700"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{t.judul}</span>
                  <span className={`line-clamp-1 text-caption ${t.mendesak ? "font-semibold text-bahaya" : "text-teks-2"}`}>{t.isi}</span>
                </span>
                <ChevronRight size={18} aria-hidden className="shrink-0 text-teks-3" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
