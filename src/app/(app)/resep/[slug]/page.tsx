"use client";
import { fotoResep } from "@/data/foto-resep";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { Stat } from "@/components/ui";
import { KATEGORI, RESEP_MAP } from "@/data/resep";
import { bahanDenganHarga, biayaPakai, hitungResep, rupiah, angka } from "@/lib/hitung";
import { supabase } from "@/lib/supabase";
import { ChefHat, ClipboardList, Calculator, Heart, Clock, Gauge, Users, Lightbulb, Sparkles } from "lucide-react";

export default function DetailResep() {
  const { slug } = useParams<{ slug: string }>();
  const r = RESEP_MAP[slug];
  const { harga, user } = useAuth();
  const [fav, setFav] = useState(false);

  useEffect(() => {
    if (!user || !r) return;
    supabase().from("favorit").select("resep_slug").eq("resep_slug", r.slug).maybeSingle().then(({ data }) => setFav(!!data));
  }, [user, r]);

  if (!r) return <main><Header judul="Resep tidak ditemukan" kembali="/resep" /></main>;
  const h = hitungResep(r, harga);
  const k = KATEGORI[r.kategori];

  const toggleFav = async () => {
    if (!user) return (window.location.href = "/masuk");
    setFav(!fav);
    if (fav) await supabase().from("favorit").delete().eq("resep_slug", r.slug);
    else await supabase().from("favorit").insert({ resep_slug: r.slug });
  };

  return (
    <main>
      <Header
        judul={r.nama}
        kembali="/resep"
        kanan={
          <button onClick={toggleFav} aria-label="Favorit" className="rounded-full p-2 hover:bg-black/5">
            <Heart size={22} className={fav ? "fill-cabai-500 text-cabai-500" : ""} />
          </button>
        }
      />
      {fotoResep(r.slug) ? (
        <img src={fotoResep(r.slug)!} alt={r.nama} width={1024} height={768} className="aspect-[4/3] w-full rounded-3xl object-cover" />
      ) : (
        <div className="grid h-40 place-items-center rounded-3xl text-7xl" style={{ background: k.warna + "1F" }}>{r.emoji}</div>
      )}
      <p className="mt-3 text-xs font-bold uppercase tracking-wide" style={{ color: k.warna }}>{k.nama}</p>
      <h2 className="text-2xl font-extrabold leading-tight">{r.nama}</h2>
      <p className="mt-1 text-tinta/70">{r.deskripsi}</p>
      <div className="mt-3 flex gap-4 text-sm text-tinta/70">
        <span className="flex items-center gap-1"><Clock size={16} />{r.durasiMenit} menit</span>
        <span className="flex items-center gap-1"><Gauge size={16} />{r.kesulitan}</span>
        <span className="flex items-center gap-1"><Users size={16} />{r.hasil} {r.satuan}</span>
      </div>

      <section className="mt-5 rounded-3xl bg-kunyit-100 p-4">
        <p className="text-sm font-bold">Perkiraan per {r.satuan}</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Stat label="Modal" nilai={rupiah(h.hppPerPorsi)} />
          <Stat label="Harga jual" nilai={rupiah(r.hargaJual)} />
          <Stat label="Untung" nilai={rupiah(h.untungPerPorsi)} warna="text-brand-600" kecil={`${angka(h.marginPersen)}%`} />
        </div>
        <p className="mt-2 text-xs text-tinta/70">
          Harga pasaran {rupiah(r.hargaPasar[0])} sampai {rupiah(r.hargaPasar[1])}. Sekali masak dapat {r.hasil} {r.satuan}, untung ±{rupiah(h.untungPerPorsi * r.hasil)}.
        </p>
      </section>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Link href={`/resep/${r.slug}/masak`} className="tombol flex-col gap-1 px-2 py-3 text-center text-sm leading-tight"><ChefHat size={20} />Mode Masak</Link>
        <Link href={`/resep/${r.slug}/rencana`} className="tombol-2 flex-col gap-1 px-2 py-3 text-center text-sm leading-tight"><ClipboardList size={20} />Rencana Jualan</Link>
        <Link href={`/hpp/baru?dari=${r.slug}`} className="tombol-2 flex-col gap-1 px-2 py-3 text-center text-sm leading-tight"><Calculator size={20} />Ubah HPP</Link>
      </div>

      <section className="kartu mt-5 p-4">
        <h3 className="font-extrabold">Bahan ({r.hasil} {r.satuan})</h3>
        <ul className="mt-2 divide-y divide-black/5">
          {r.bahan.map(([key, q]) => {
            const b = bahanDenganHarga(key, harga);
            if (!b) return null;
            return (
              <li key={key} className="flex justify-between py-2 text-sm">
                <span>{b.nama}</span>
                <span className="text-right">
                  <b>{angka(q)} {b.satuan}</b>
                  <span className="block text-xs text-tinta/65">{rupiah(biayaPakai(key, q, harga))}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <h4 className="mt-3 text-sm font-bold text-tinta/70">Kemasan</h4>
        <ul className="divide-y divide-black/5">
          {r.kemasan.map(([key, q]) => {
            const b = bahanDenganHarga(key, harga)!;
            return (
              <li key={key} className="flex justify-between py-2 text-sm">
                <span>{b.nama}</span>
                <span><b>{q} {b.satuan}</b> <span className="text-xs text-tinta/65">{rupiah(biayaPakai(key, q, harga))}</span></span>
              </li>
            );
          })}
          <li className="flex justify-between py-2 text-sm"><span>Gas (perkiraan)</span><span className="text-xs text-tinta/65">{rupiah(r.gasPerMasak)}</span></li>
        </ul>
        <div className="mt-2 flex justify-between border-t border-dashed border-black/20 pt-2 font-bold">
          <span>Total modal sekali masak</span><span>{rupiah(h.totalBatch)}</span>
        </div>
      </section>

      <section className="kartu mt-4 p-4">
        <h3 className="font-extrabold">Cara membuat</h3>
        <ol className="mt-2 space-y-3">
          {r.langkah.map((l, i) => (
            <li key={i} className="flex gap-3 text-sm">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">{i + 1}</span>
              <span>{l.t}{l.menit ? <span className="ml-1 text-xs font-semibold text-kunyit-500">⏱ {l.menit} mnt</span> : null}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-4 rounded-2xl bg-brand-50 p-4">
        <h3 className="flex items-center gap-2 font-extrabold"><Lightbulb size={18} className="text-kunyit-500" />Tips jualan</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {r.tips.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </section>

      <Link href={`/alat/tanya-resep?resep=${r.slug}`} className="tombol-2 mt-4 w-full">
        <Sparkles size={18} /> Tanya AI: ganti bahan, tekan modal, atau ubah porsi
      </Link>
    </main>
  );
}
