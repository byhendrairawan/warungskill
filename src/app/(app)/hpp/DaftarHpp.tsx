"use client";
import { denganKatalog } from "@/components/DenganKatalog";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { Memuat, FotoResep, GagalMuat } from "@/components/ui";
import { pesanGalat } from "@/lib/galat";
import { ambil } from "@/lib/db";
import { hitungHpp, type DataHpp } from "@/lib/hpp";
import { rupiah } from "@/lib/hitung";
import type { ResepKartu } from "@/data/kategori";
import { Plus, ChevronRight, ChevronDown, Calculator, TrendingUp } from "lucide-react";
import { cekHargaBerubah, perluPerhatian } from "@/lib/peringatan-hpp";


function DaftarHpp({ resep: RESEP }: { resep: ResepKartu[] }) {
  const { user, siap, harga } = useAuth();
  const [semua, setSemua] = useState(false);
  const [list, setList] = useState<(DataHpp & { id: string; updated_at: string })[] | null>(null);
  const [galat, setGalat] = useState("");
  const [ulang, setUlang] = useState(0);

  useEffect(() => {
    if (!siap) return;
    if (!user) return setList([]);
    setGalat("");
    ambil((sb) => sb.from("hpp").select("*").order("updated_at", { ascending: false }))
      .then((data) => setList((data as never) ?? []))
      .catch((e) => setGalat(pesanGalat(e, "Gagal memuat hitungan tersimpan")));
  }, [user, siap, ulang]);

  return (
    <main>
      <Header judul="Kalkulator HPP" />
      <section className="relative overflow-hidden rounded-[28px] bg-brand-600 p-5 text-white shadow-angkat">
        <Calculator size={140} strokeWidth={1.25} className="absolute -bottom-6 -right-6 rotate-[-12deg] text-white/10" aria-hidden />
        <p className="judul relative text-[22px] leading-tight">Hitung modal, harga jual & balik modal untuk resepmu sendiri</p>
        <p className="relative mt-2 text-sm text-white">Masukkan bahan, harga beli, dan takaran. Semua dihitung otomatis.</p>
        <Link href="/hpp/baru" className="relative mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 py-3 font-extrabold text-brand-700 shadow-lembut transition active:scale-[.98] hover:bg-brand-50">
          <Plus size={18} /> Hitung resep baru
        </Link>
      </section>

      <h2 className="mt-7 text-lg font-extrabold">Hitungan tersimpan</h2>
      {list && list.some((d) => perluPerhatian(cekHargaBerubah(d, harga))) && (
        <p role="alert" className="mt-1 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-amber-200">
          Harga bahan naik di {list.filter((d) => perluPerhatian(cekHargaBerubah(d, harga))).length} hitungan. Buka hitungannya untuk melihat modal baru & saran harga jual.
        </p>
      )}
      <div className="mt-2 space-y-2">
        {galat ? (
          <GagalMuat pesan={galat} onUlang={() => setUlang((n) => n + 1)} />
        ) : list === null ? (
          <Memuat />
        ) : list.length === 0 ? (
          <p className="rounded-2xl border-2 border-dashed border-garis p-4 text-sm text-tinta/75">
            {user ? "Belum ada hitungan. Mulai dari resep baru atau dari resep bawaan di bawah." : "Kamu tetap bisa menghitung tanpa akun. Daftar gratis kalau ingin hitunganmu tersimpan."}
          </p>
        ) : (
          list.map((d) => {
            const h = hitungHpp(d);
            const c = cekHargaBerubah(d, harga);
            const jual = d.harga_jual ?? 0;
            return (
              <Link key={d.id} href={`/hpp/${d.id}`} className="kartu kartu-tekan flex items-center gap-3 p-4">
                <div className="flex-1">
                  <p className="font-bold">{d.nama || "Tanpa nama"}</p>
                  <p className="text-xs text-tinta/70">HPP {rupiah(h.hpp)}/{d.satuan} · Jual {rupiah(jual)}</p>
                  <p className={`mt-0.5 text-sm font-extrabold ${jual - h.hpp > 0 ? "text-untung" : "text-cabai-600"}`}>{jual - h.hpp > 0 ? "+" : ""}{rupiah(jual - h.hpp)}/{d.satuan}</p>
                  {perluPerhatian(c) && (
                    <p className="mt-1 inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-900 ring-1 ring-amber-200">
                      <TrendingUp size={12} aria-hidden />Harga bahan naik: modal +{rupiah(c.selisih)} ({c.berubah.length} bahan)
                    </p>
                  )}
                </div>
                <ChevronRight size={18} className="text-tinta/55" />
              </Link>
            );
          })
        )}
      </div>

      <h2 className="mt-7 text-lg font-extrabold">Mulai dari resep bawaan</h2>
      <p className="text-xs text-tinta/70">Salin takaran resep lalu ubah bahan, porsi, atau harganya.</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {(semua ? RESEP : RESEP.slice(0, 6)).map((r) => {
          return (
            <Link key={r.slug} href={`/hpp/baru?dari=${r.slug}`} className="kartu kartu-tekan flex items-center gap-2.5 p-2">
              <FotoResep r={r} className="size-12 shrink-0 rounded-2xl" />
              <span className="line-clamp-2 text-sm font-bold leading-tight">{r.nama}</span>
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

export default denganKatalog(DaftarHpp, "Kalkulator HPP");
