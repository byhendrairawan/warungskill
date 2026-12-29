"use client";
import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { ChevronRight, Search, X } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { Kosong } from "@/components/dasar";
import { IkonHitungHpp, IkonLangganan, IkonPapanMenu } from "@/components/ikon";
import { Header } from "@/components/Nav";
import { FotoResep } from "@/components/ui";
import { SEMUA_ALAT } from "@/data/alat";
import { cariDi } from "@/lib/cari";
import { ambilSemua } from "@/lib/db";
import { angka, hitungResep, rupiah } from "@/lib/hitung";
import { ingat, simpanIngatan } from "@/lib/ingat";
import { useKatalog } from "@/lib/katalog";
import { nomorWa } from "@/lib/wa";

type Milik = { menu: { id: string; nama: string; harga: number }[]; hpp: { id: string; nama: string; harga_jual: number | null }[]; pelanggan: { id: string; nama: string; wa: string | null }[] };
const KOSONG: Milik = { menu: [], hpp: [], pelanggan: [] };

/** Yang ditawarkan sebelum mengetik: halaman yang sering dicari tapi letaknya agak dalam */
const SARAN = ["/jualan/kasbon", "/jualan/pesanan", "/jualan/stok", "/alat/harga-jual", "/alat/label", "/jualan/laporan/kur"];

export default function HalamanCari() {
  const { user, harga } = useAuth();
  const { resep, galat: galatResep, ulang } = useKatalog();
  const [q, setQ] = useState("");
  const [milik, setMilik] = useState<Milik>(() => ingat<Milik>(user?.id, "cari") ?? KOSONG);
  const uid = user?.id;
  useEffect(() => {
    const awal = new URLSearchParams(window.location.search).get("q");
    if (awal) setQ(awal.slice(0, 80));
  }, []);
  useEffect(() => {
    if (!uid) return;
    let batal = false;
    // Tiap bagian boleh gagal sendiri: pencarian alat & resep tetap jalan tanpa sinyal
    const aman = <T,>(j: Promise<T[]>) => j.catch(() => [] as T[]);
    Promise.all([
      aman(ambilSemua<Milik["menu"][number]>((sb) => sb.from("menu").select("id,nama,harga").order("nama").order("id"))),
      aman(ambilSemua<Milik["hpp"][number]>((sb) => sb.from("hpp").select("id,nama,harga_jual").order("nama").order("id"))),
      aman(ambilSemua<Milik["pelanggan"][number]>((sb) => sb.from("pelanggan").select("id,nama,wa").order("nama").order("id"))),
    ]).then(([menu, hpp, pelanggan]) => {
      if (batal) return;
      setMilik({ menu, hpp, pelanggan });
      if (menu.length || hpp.length || pelanggan.length) simpanIngatan(uid, "cari", { menu, hpp, pelanggan });
    });
    return () => {
      batal = true;
    };
  }, [uid]);

  const kata = useDeferredValue(q).trim();
  const h = useMemo(
    () =>
      kata && {
        alat: cariDi(kata, SEMUA_ALAT, (a) => [a.t, `${a.d} ${a.kata ?? ""}`]),
        menu: cariDi(kata, milik.menu, (m) => [m.nama]),
        hpp: cariDi(kata, milik.hpp, (m) => [m.nama]),
        pelanggan: cariDi(kata, milik.pelanggan, (p) => [p.nama, `${p.wa ?? ""} ${nomorWa(p.wa)} ${nomorWa(p.wa).replace(/^62/, "0")}`]),
        resep: cariDi(kata, resep ?? [], (r) => [r.nama, r.asal], 6),
      },
    [kata, milik, resep],
  );
  const adaHasil = !!h && Object.values(h).some((x) => x.jumlah > 0);
  const saran = SARAN.flatMap((s) => SEMUA_ALAT.find((a) => a.href === s) ?? []);

  return (
    <main className="halaman-sempit">
      <Header judul="Cari" kembali="/" />
      <label className="relative block">
        <span className="sr-only">Cari resep, alat, menu, atau pelanggan</span>
        <Search size={20} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-teks-3" />
        <input type="search" enterKeyHint="search" autoFocus autoComplete="off" maxLength={80} className="input min-h-[52px] rounded-full pr-12 pl-11 [&::-webkit-search-cancel-button]:hidden" placeholder="Resep, alat, menu, pelanggan" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button type="button" aria-label="Hapus pencarian" onClick={() => setQ("")} className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full text-teks-3 active:bg-kertas"><X size={18} /></button>}
      </label>

      {!h ? (
        <Bagian judul="Sering dicari">{saran.map((a) => <Baris key={a.href} href={a.href} ikon={<a.icon size={26} aria-hidden className="text-brand-700" />} t={a.t} d={a.d} />)}</Bagian>
      ) : (
        <>
          <p role="status" className="sr-only">{adaHasil ? `${Object.values(h).reduce((s, x) => s + x.jumlah, 0)} hasil` : "Tidak ada hasil"}</p>
          {h.alat.jumlah > 0 && <Bagian judul="Alat & halaman">{h.alat.isi.map((a) => <Baris key={a.href} href={a.href} ikon={<a.icon size={26} aria-hidden className="text-brand-700" />} t={a.t} d={a.d} />)}</Bagian>}
          {h.menu.jumlah > 0 && <Bagian judul="Menu jualanmu">{h.menu.isi.map((m) => <Baris key={m.id} href="/jualan/menu" ikon={<IkonPapanMenu size={26} aria-hidden className="text-brand-700" />} t={m.nama} d={`Jual ${rupiah(Number(m.harga))}`} />)}</Bagian>}
          {h.hpp.jumlah > 0 && <Bagian judul="Hitungan HPP">{h.hpp.isi.map((m) => <Baris key={m.id} href={`/hpp/${m.id}`} ikon={<IkonHitungHpp size={26} aria-hidden className="text-brand-700" />} t={m.nama} d={m.harga_jual ? `Jual ${rupiah(Number(m.harga_jual))}` : "Belum ada harga jual"} />)}</Bagian>}
          {h.pelanggan.jumlah > 0 && <Bagian judul="Pelanggan">{h.pelanggan.isi.map((p) => <Baris key={p.id} href={`/jualan/pelanggan?lihat=${p.id}`} ikon={<IkonLangganan size={26} aria-hidden className="text-brand-700" />} t={p.nama} d={p.wa ?? "Tanpa nomor"} />)}</Bagian>}
          {h.resep.jumlah > 0 && (
            <Bagian judul="Resep" lanjut={h.resep.jumlah > h.resep.isi.length ? { href: `/resep?q=${encodeURIComponent(kata)}`, t: `Lihat semua ${angka(h.resep.jumlah)} resep` } : undefined}>
              {h.resep.isi.map((r) => <Baris key={r.slug} href={`/resep/${r.slug}`} ikon={<FotoResep r={r} className="size-11 rounded-xl" />} t={r.nama} d={`Modal ${rupiah(hitungResep(r, harga).hppPerPorsi)}, jual ${rupiah(r.hargaJual)}`} />)}
            </Bagian>
          )}
          {!resep && !galatResep && <p className="mt-4 text-sm text-teks-2">Memuat daftar resep…</p>}
          {galatResep && <p className="mt-4 text-sm text-teks-2">Daftar resep belum termuat. <button type="button" className="min-h-11 font-bold text-brand-700 underline" onClick={ulang}>Coba lagi</button></p>}
          {!adaHasil && resep && <div className="mt-4"><Kosong ikon={Search} judul={`Tidak ada hasil untuk "${kata}"`} teks="Coba satu kata saja, atau nama bahan utamanya di halaman Resep." /></div>}
        </>
      )}
    </main>
  );
}

function Bagian({ judul, lanjut, children }: { judul: string; lanjut?: { href: string; t: string }; children: React.ReactNode }) {
  return (
    <section aria-label={judul} className="mt-5">
      <h2 className="text-base font-extrabold">{judul}</h2>
      <ul className="kartu mt-2 divide-y divide-garis overflow-hidden">{children}</ul>
      {lanjut && <Link href={lanjut.href} className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-brand-700">{lanjut.t}<ChevronRight size={16} aria-hidden /></Link>}
    </section>
  );
}

function Baris({ href, ikon, t, d }: { href: string; ikon: React.ReactNode; t: string; d: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-15 items-center gap-3 px-4 py-2 active:bg-kertas">
        <span className="grid w-11 shrink-0 place-items-center">{ikon}</span>
        <span className="min-w-0 flex-1"><span className="line-clamp-2 leading-snug font-bold">{t}</span><span className="line-clamp-1 text-caption text-teks-2">{d}</span></span>
        <ChevronRight size={18} aria-hidden className="shrink-0 text-teks-3" />
      </Link>
    </li>
  );
}
