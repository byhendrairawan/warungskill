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
import { angka, rupiah } from "@/lib/hitung";
import type { ResepKartu } from "@/data/kategori";
import { Plus, ChevronRight, ChevronDown, Calculator, TrendingUp, Search } from "lucide-react";
import { Kosong, Kotak, Tombol } from "@/components/dasar";
import { cekHargaBerubah, perluPerhatian } from "@/lib/peringatan-hpp";


function DaftarHpp({ resep: RESEP }: { resep: ResepKartu[] }) {
  const { user, siap, harga } = useAuth();
  // Resep bawaan ada >1.000: tampilkan bertahap + bisa dicari, bukan dibuka semuanya sekaligus
  const [cari, setCari] = useState("");
  const [tampil, setTampil] = useState(6);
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
      <section className="relative overflow-hidden rounded-3xl bg-brand-600 p-5 text-white shadow-angkat">
        <Calculator size={140} strokeWidth={1.25} className="absolute -bottom-6 -right-6 rotate-[-12deg] text-white/10" aria-hidden />
        <p className="judul relative text-xl leading-tight">Hitung modal, harga jual & balik modal untuk resepmu sendiri</p>
        <p className="relative mt-2 text-sm text-white">Masukkan bahan, harga beli, dan takaran. Semua dihitung otomatis.</p>
        <Link href="/hpp/baru" className="relative mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 py-3 font-extrabold text-brand-700 shadow-lembut transition active:scale-[.98] hover:bg-brand-50">
          <Plus size={18} /> Hitung resep baru
        </Link>
      </section>

      <h2 className="mt-7 text-lg font-extrabold">Hitungan tersimpan</h2>
      {list && list.some((d) => perluPerhatian(cekHargaBerubah(d, harga))) && (
        <div className="mt-2">
          <Kotak nada="peringatan" role="status">Harga bahan naik di {list.filter((d) => perluPerhatian(cekHargaBerubah(d, harga))).length} hitungan. Buka hitungannya untuk melihat modal baru & saran harga jual.</Kotak>
        </div>
      )}
      <div className="mt-2 space-y-2">
        {galat ? (
          <GagalMuat pesan={galat} onUlang={() => setUlang((n) => n + 1)} />
        ) : list === null ? (
          <Memuat />
        ) : list.length === 0 ? (
          <Kosong ikon={Calculator} judul={user ? "Belum ada hitungan" : "Hitunganmu belum tersimpan"} teks={user ? "Mulai dari resep baru, atau salin resep bawaan di bawah lalu ubah harganya." : "Masuk supaya hitunganmu tersimpan di akun dan bisa dibuka lagi."} aksi={user ? undefined : <Tombol href="/masuk?mode=masuk&lanjut=/hpp" varian="kedua">Masuk</Tombol>} />
        ) : (
          list.map((d) => {
            const h = hitungHpp(d);
            const c = cekHargaBerubah(d, harga);
            const jual = d.harga_jual ?? 0;
            return (
              <Link key={d.id} href={`/hpp/${d.id}`} className="kartu kartu-tekan flex items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{d.nama || "Tanpa nama"}</p>
                  <p className="text-caption text-teks-2">Modal {rupiah(h.hpp)} · Jual {rupiah(jual)} per {d.satuan}</p>
                  <p className={`mt-0.5 text-sm font-extrabold ${jual - h.hpp > 0 ? "text-untung" : "text-bahaya"}`}>{jual - h.hpp > 0 ? `Untung ${rupiah(jual - h.hpp)}` : `Rugi ${rupiah(h.hpp - jual)}`}/{d.satuan}{jual > 0 && jual - h.hpp > 0 ? <span className="font-semibold text-teks-3"> · {Math.round(((jual - h.hpp) / jual) * 100)}%</span> : null}</p>
                  {perluPerhatian(c) && (
                    <p className="mt-1 inline-flex items-center gap-1 rounded-lg bg-peringatan-50 px-2 py-0.5 text-caption font-bold text-peringatan">
                      <TrendingUp size={12} aria-hidden />Harga bahan naik: modal +{rupiah(c.selisih)} ({c.berubah.length} bahan)
                    </p>
                  )}
                </div>
                <ChevronRight size={18} className="text-teks-3" />
              </Link>
            );
          })
        )}
      </div>

      <h2 className="mt-7 text-lg font-extrabold">Mulai dari resep bawaan</h2>
      <p className="text-caption text-teks-2">Salin takaran resep lalu ubah bahan, porsi, atau harganya.</p>
      <label className="relative mt-3 block">
        <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-teks-3" />
        <input type="search" className="input pl-10" placeholder={`Cari dari ${RESEP.length} resep, mis. risol`} aria-label="Cari resep bawaan" value={cari} onChange={(e) => { setCari(e.target.value); setTampil(6); }} />
      </label>
      {(() => {
        const kata = cari.trim().toLowerCase();
        const cocok = kata ? RESEP.filter((r) => r.nama.toLowerCase().includes(kata)) : RESEP;
        if (!cocok.length) return <p className="mt-3 text-sm text-teks-2">Tidak ada resep bernama &quot;{cari}&quot;. Coba kata lain, atau <Link href="/hpp/baru" className="font-bold text-brand-700 underline">hitung resep baru</Link>.</p>;
        return (
          <>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
              {cocok.slice(0, tampil).map((r) => (
                <Link key={r.slug} href={`/hpp/baru?dari=${r.slug}`} className="kartu kartu-tekan flex items-center gap-2.5 p-2">
                  <FotoResep r={r} className="size-12 shrink-0 rounded-2xl" />
                  <span className="line-clamp-2 text-sm font-bold leading-tight">{r.nama}</span>
                </Link>
              ))}
            </div>
            {cocok.length > tampil && (
              <Tombol varian="kedua" penuh className="mt-3" onClick={() => setTampil((n) => n + 24)}>
                Tampilkan lagi <span className="font-semibold text-teks-3">({angka(cocok.length - tampil)} lainnya)</span>
                <ChevronDown size={18} aria-hidden />
              </Tombol>
            )}
          </>
        );
      })()}
    </main>
  );
}

export default denganKatalog(DaftarHpp, "Kalkulator HPP");
