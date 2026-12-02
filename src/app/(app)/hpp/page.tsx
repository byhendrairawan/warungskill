"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { Memuat } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { hitungHpp, type DataHpp } from "@/lib/hpp";
import { rupiah } from "@/lib/hitung";
import { RESEP } from "@/data/resep";
import { Plus, ChevronRight, Calculator } from "lucide-react";

export default function DaftarHpp() {
  const { user, siap } = useAuth();
  const [list, setList] = useState<(DataHpp & { id: string; updated_at: string })[] | null>(null);

  useEffect(() => {
    if (!siap) return;
    if (!user) return setList([]);
    supabase().from("hpp").select("*").order("updated_at", { ascending: false }).then(({ data }) => setList((data as never) ?? []));
  }, [user, siap]);

  return (
    <main>
      <Header judul="Kalkulator HPP" />
      <section className="rounded-3xl bg-brand-600 p-5 text-white">
        <Calculator />
        <p className="mt-2 text-lg font-extrabold leading-tight">Hitung modal, harga jual & balik modal untuk resepmu sendiri</p>
        <p className="mt-1 text-sm text-white/80">Masukkan bahan, harga beli, dan takaran. Semua dihitung otomatis.</p>
        <Link href="/hpp/baru" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-kunyit-400 px-4 py-3 font-bold text-brand-900">
          <Plus size={18} /> Hitung resep baru
        </Link>
      </section>

      <h2 className="mt-6 font-extrabold">Hitungan tersimpan</h2>
      <div className="mt-2 space-y-2">
        {list === null ? (
          <Memuat />
        ) : list.length === 0 ? (
          <p className="kartu p-4 text-sm text-tinta/60">
            {user ? "Belum ada hitungan. Mulai dari resep baru atau dari resep bawaan di bawah." : "Masuk untuk menyimpan hitunganmu. Kamu tetap bisa menghitung tanpa masuk."}
          </p>
        ) : (
          list.map((d) => {
            const h = hitungHpp(d);
            const jual = d.harga_jual ?? 0;
            return (
              <Link key={d.id} href={`/hpp/${d.id}`} className="kartu flex items-center gap-3 p-4">
                <div className="flex-1">
                  <p className="font-bold">{d.nama || "Tanpa nama"}</p>
                  <p className="text-xs text-tinta/60">HPP {rupiah(h.hpp)}/{d.satuan} · Jual {rupiah(jual)} · Untung {rupiah(jual - h.hpp)}</p>
                </div>
                <ChevronRight size={18} className="text-tinta/40" />
              </Link>
            );
          })
        )}
      </div>

      <h2 className="mt-6 font-extrabold">Mulai dari resep bawaan</h2>
      <p className="text-xs text-tinta/60">Salin takaran resep lalu ubah bahan, porsi, atau harganya.</p>
      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-2">
        {RESEP.map((r) => (
          <Link key={r.slug} href={`/hpp/baru?dari=${r.slug}`} className="chip">{r.emoji} {r.nama}</Link>
        ))}
      </div>
    </main>
  );
}
