"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { Memuat, FotoResep, GagalMuat } from "@/components/ui";
import { AksiJudul, BilahModal, Kosong, Kotak, Lencana, Tombol } from "@/components/dasar";
import { pesanGalat } from "@/lib/galat";
import { ambil } from "@/lib/db";
import { drafBaru, type DrafHpp } from "@/lib/draf-hpp";
import { hitungHpp, type DataHpp } from "@/lib/hpp";
import { angka, rupiah } from "@/lib/hitung";
import { ingat, simpanIngatan } from "@/lib/ingat";
import { useKatalog } from "@/lib/katalog";
import { cekHargaBerubah, perluPerhatian } from "@/lib/peringatan-hpp";
import { ChevronDown, ChevronRight, PencilLine, Plus, Search, TrendingUp } from "lucide-react";
import { IkonHitungHpp } from "@/components/ikon";

type Tersimpan = DataHpp & { id: string; updated_at: string };
const URUTAN = { baru: "Terbaru", tipis: "Untung paling tipis", nama: "Nama A-Z" } as const;
type Urutan = keyof typeof URUTAN;

export default function DaftarHpp() {
  const { user, siap, harga } = useAuth();
  const [list, setList] = useState<Tersimpan[] | null>(() => ingat<Tersimpan[]>(user?.id, "hpp"));
  const [galat, setGalat] = useState("");
  const [ulang, setUlang] = useState(0);
  const [cari, setCari] = useState("");
  const [urutan, setUrutan] = useState<Urutan>("baru");
  const [draf, setDraf] = useState<DrafHpp[]>([]);

  useEffect(() => {
    if (!siap) return;
    setDraf(drafBaru(user?.id ?? null));
    if (!user) return setList([]);
    setGalat("");
    ambil((sb) => sb.from("hpp").select("*").order("updated_at", { ascending: false }))
      .then((data) => {
        setList((data as never) ?? []);
        simpanIngatan(user.id, "hpp", data ?? []);
      })
      .catch((e) => setGalat(pesanGalat(e, "Gagal memuat hitungan tersimpan")));
  }, [user, siap, ulang]);

  const baris = useMemo(
    () =>
      (list ?? []).map((d) => {
        const { hpp } = hitungHpp(d);
        const jual = Number(d.harga_jual ?? 0);
        const c = cekHargaBerubah(d, harga);
        return { d, hpp, jual, untung: jual - hpp, margin: jual > 0 ? (jual - hpp) / jual : -Infinity, naik: perluPerhatian(c) ? c : null };
      }),
    [list, harga],
  );
  const kata = cari.trim().toLowerCase();
  const tampil = baris.filter((b) => !kata || b.d.nama.toLowerCase().includes(kata));
  if (urutan === "tipis") tampil.sort((a, b) => a.margin - b.margin);
  if (urutan === "nama") tampil.sort((a, b) => a.d.nama.localeCompare(b.d.nama));
  const naik = baris.filter((b) => b.naik).length;
  const adaIsi = baris.length > 0;

  return (
    <main>
      <Header judul="Kalkulator HPP" kanan={adaIsi && <AksiJudul utama ikon={Plus} href="/hpp/baru">Hitung baru</AksiJudul>} />
      {list && !adaIsi && !galat && (
        <section className="rounded-3xl bg-brand-600 p-5 text-white">
          <p className="judul text-xl leading-tight">Hitung modal, harga jual & balik modal resepmu sendiri</p>
          <p className="mt-2 text-sm text-white">Isi bahan, harga beli, dan takarannya.</p>
          <Link href="/hpp/baru" className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 py-3 font-extrabold text-brand-700 transition active:scale-[.98] hover:bg-brand-50">
            <Plus size={18} /> Hitung resep baru
          </Link>
        </section>
      )}

      {draf.length > 0 && (
        <ul className={`space-y-2 ${adaIsi ? "mb-4" : "mt-4"}`}>
          {draf.map((x) => (
            <li key={x.waktu}>
              <Link href={`/hpp/baru${x.d.dari_resep ? `?dari=${encodeURIComponent(x.d.dari_resep)}` : ""}`} className="kartu kartu-tekan flex min-h-14 items-center gap-3 px-4 py-2.5">
                <PencilLine size={20} className="shrink-0 text-brand-700" aria-hidden />
                <span className="min-w-0 flex-1"><span className="line-clamp-2 font-bold leading-snug">Lanjutkan {x.d.nama || "hitungan tanpa nama"}</span><span className="block text-caption text-teks-2">Belum disimpan, terakhir diubah {new Date(x.waktu).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span></span>
                <ChevronRight size={18} className="shrink-0 text-teks-3" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className={`flex items-center justify-between gap-2 ${adaIsi ? "" : "mt-7"}`}>
        <h2 className="text-lg font-extrabold">Hitungan tersimpan {adaIsi && <span className="text-sm font-semibold text-teks-3">({angka(baris.length)})</span>}</h2>
        {baris.length > 2 && (
          <select aria-label="Urutkan hitungan" value={urutan} onChange={(e) => setUrutan(e.target.value as Urutan)} className="min-h-11 max-w-44 truncate rounded-full bg-white px-3 text-sm font-bold ring-1 ring-garis">
            {(Object.keys(URUTAN) as Urutan[]).map((k) => <option key={k} value={k}>{URUTAN[k]}</option>)}
          </select>
        )}
      </div>
      {naik > 0 && (
        <div className="mt-2">
          <Kotak nada="peringatan" role="status">Harga bahan naik di {naik} hitungan. Buka hitungannya untuk melihat modal baru & saran harga jual.</Kotak>
        </div>
      )}
      {baris.length > 6 && (
        <label className="relative mt-3 block">
          <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-teks-3" />
          <input type="search" aria-label="Cari hitungan tersimpan" className="input rounded-full pl-10" placeholder="Cari hitunganmu" value={cari} onChange={(e) => setCari(e.target.value)} />
        </label>
      )}
      <div className="mt-2">
        {galat && !adaIsi ? (
          <GagalMuat pesan={galat} onUlang={() => setUlang((n) => n + 1)} />
        ) : list === null ? (
          <Memuat />
        ) : !adaIsi ? (
          <Kosong ikon={IkonHitungHpp} judul={user ? "Belum ada hitungan" : "Hitunganmu belum tersimpan"} teks={user ? "Mulai dari resep baru, atau salin resep bawaan di bawah lalu ubah harganya." : "Masuk supaya hitunganmu tersimpan di akun dan bisa dibuka lagi."} aksi={user ? undefined : <Tombol href="/masuk?mode=masuk&lanjut=/hpp" varian="kedua">Masuk</Tombol>} />
        ) : tampil.length === 0 ? (
          <p className="py-4 text-center text-sm text-teks-2">Tidak ada hitungan bernama &quot;{cari}&quot;. <button type="button" className="min-h-11 font-bold text-brand-700 underline" onClick={() => setCari("")}>Hapus pencarian</button></p>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2 md:gap-3 xl:grid-cols-3">
            {tampil.map(({ d, hpp, jual, untung, margin, naik: c }) => (
              <li key={d.id} className="min-w-0">
                <Link href={`/hpp/${d.id}`} className="kartu kartu-tekan flex h-full flex-col gap-2 p-4">
                  <span className="flex items-start justify-between gap-3">
                    <span className="line-clamp-2 min-w-0 font-bold leading-snug">{d.nama || "Tanpa nama"}</span>
                    <span className={`shrink-0 text-right font-extrabold leading-snug ${Math.round(untung) > 0 ? "text-untung" : Math.round(untung) < 0 ? "text-bahaya" : "text-teks-2"}`}>{Math.round(untung) > 0 ? `Untung ${rupiah(untung)}` : Math.round(untung) < 0 ? `Rugi ${rupiah(-untung)}` : "Impas"}<span className="block text-caption font-semibold text-teks-3">per {d.satuan}{untung > 0 ? `, ${Math.round(margin * 100)}%` : ""}</span></span>
                  </span>
                  <BilahModal modal={hpp} jual={jual} />
                  <span className="flex flex-wrap justify-between gap-x-3 text-caption text-teks-2"><span>Modal <b className="text-tinta">{rupiah(hpp)}</b></span><span>Jual <b className="text-tinta">{rupiah(jual)}</b></span></span>
                  {c && <Lencana nada="peringatan"><TrendingUp size={12} aria-hidden className="shrink-0" />Harga bahan naik, modal +{rupiah(c.selisih)}</Lencana>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ResepBawaan />
    </main>
  );
}

/** Katalog resep (±590 KB) dimuat terpisah, jadi hitungan tersimpan tidak ikut menunggu */
function ResepBawaan() {
  const { resep, galat, ulang } = useKatalog();
  // Resep bawaan ada >1.000: tampilkan bertahap + bisa dicari, bukan dibuka semuanya sekaligus
  const [cari, setCari] = useState("");
  const [tampil, setTampil] = useState(6);
  const kata = cari.trim().toLowerCase();
  const cocok = !resep ? [] : kata ? resep.filter((r) => r.nama.toLowerCase().includes(kata)) : resep;
  return (
    <section aria-labelledby="judul-bawaan" className="mt-7">
      <h2 id="judul-bawaan" className="text-lg font-extrabold">Mulai dari resep bawaan</h2>
      <p className="text-caption text-teks-2">Salin takaran resep lalu ubah bahan, porsi, atau harganya.</p>
      {galat ? <div className="mt-3"><GagalMuat pesan="Daftar resep gagal dimuat. Periksa internet." onUlang={ulang} /></div> : !resep ? <div className="mt-3"><Memuat /></div> : (
        <>
          <label className="relative mt-3 block">
            <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-teks-3" />
            <input type="search" className="input rounded-full pl-10" placeholder={`Cari dari ${angka(resep.length)} resep`} aria-label="Cari resep bawaan" value={cari} onChange={(e) => { setCari(e.target.value); setTampil(6); }} />
          </label>
          {!cocok.length && <p className="mt-3 text-sm text-teks-2">Tidak ada resep bernama &quot;{cari}&quot;. Coba kata lain, atau <Link href="/hpp/baru" className="font-bold text-brand-700 underline">hitung resep baru</Link>.</p>}
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
            {cocok.slice(0, tampil).map((r) => (
              <Link key={r.slug} href={`/hpp/baru?dari=${r.slug}`} className="kartu kartu-tekan flex items-center gap-2.5 p-2">
                <FotoResep r={r} className="size-14 shrink-0 rounded-2xl" />
                <span className="line-clamp-3 text-sm font-bold leading-tight">{r.nama}</span>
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
      )}
    </section>
  );
}
