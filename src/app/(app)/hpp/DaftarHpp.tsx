"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { Memuat, FotoResep } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { hitungHpp, type DataHpp } from "@/lib/hpp";
import { rupiah } from "@/lib/hitung";
import type { ResepKartu } from "@/data/kategori";
import { Plus, ChevronRight, ChevronDown } from "lucide-react";


export default function DaftarHpp({ resep: RESEP }: { resep: ResepKartu[] }) {
  const { user, siap } = useAuth();
  const [semua, setSemua] = useState(false);
  const [list, setList] = useState<(DataHpp & { id: string; updated_at: string })[] | null>(null);

  useEffect(() => {
    if (!siap) return;
    if (!user) return setList([]);
    supabase().from("hpp").select("*").order("updated_at", { ascending: false }).then(({ data }) => setList((data as never) ?? []));
  }, [user, siap]);

  return (
    <main>
      <Header judul="Kalkulator HPP" />
      <section className="rounded-xl bg-brand-900 p-5 text-krem">
        <p className="judul text-[22px] font-bold leading-tight">Hitung modal, harga jual & balik modal untuk resepmu sendiri</p>
        <p className="mt-2 text-sm text-krem/75">Masukkan bahan, harga beli, dan takaran. Semua dihitung otomatis.</p>
        <Link href="/hpp/baru" className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-kunyit-400 px-4 py-3 font-bold text-brand-900 transition active:scale-[.98] hover:bg-kunyit-500">
          <Plus size={18} /> Hitung resep baru
        </Link>
      </section>

      <h2 className="mt-7 text-lg font-bold">Hitungan tersimpan</h2>
      <div className="mt-2 space-y-2">
        {list === null ? (
          <Memuat />
        ) : list.length === 0 ? (
          <p className="border-y border-dashed border-tinta/25 py-4 text-sm text-tinta/70">
            {user ? "Belum ada hitungan. Mulai dari resep baru atau dari resep bawaan di bawah." : "Kamu tetap bisa menghitung tanpa akun. Daftar gratis kalau ingin hitunganmu tersimpan."}
          </p>
        ) : (
          list.map((d) => {
            const h = hitungHpp(d);
            const jual = d.harga_jual ?? 0;
            return (
              <Link key={d.id} href={`/hpp/${d.id}`} className="kartu kartu-tekan flex items-center gap-3 p-4">
                <div className="flex-1">
                  <p className="font-bold">{d.nama || "Tanpa nama"}</p>
                  <p className="text-xs text-tinta/70">HPP {rupiah(h.hpp)}/{d.satuan} · Jual {rupiah(jual)} · Untung {rupiah(jual - h.hpp)}</p>
                </div>
                <ChevronRight size={18} className="text-tinta/55" />
              </Link>
            );
          })
        )}
      </div>

      <h2 className="mt-7 text-lg font-bold">Mulai dari resep bawaan</h2>
      <p className="text-xs text-tinta/70">Salin takaran resep lalu ubah bahan, porsi, atau harganya.</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {(semua ? RESEP : RESEP.slice(0, 6)).map((r) => {
          return (
            <Link key={r.slug} href={`/hpp/baru?dari=${r.slug}`} className="kartu kartu-tekan flex items-center gap-2 p-2">
              <FotoResep r={r} className="size-10 shrink-0 rounded-lg" />
              <span className="line-clamp-2 text-sm font-semibold leading-tight">{r.nama}</span>
            </Link>
          );
        })}
      </div>
      <button onClick={() => setSemua(!semua)} aria-expanded={semua} className="tombol-2 mt-3 w-full">
        {semua ? "Tampilkan lebih sedikit" : `Lihat semua ${RESEP.length} resep`}
        <ChevronDown size={18} className={`transition ${semua ? "rotate-180" : ""}`} />
      </button>
    </main>
  );
}
