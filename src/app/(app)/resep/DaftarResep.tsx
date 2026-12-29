"use client";
import { denganKatalog } from "@/components/DenganKatalog";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { FotoResep, KartuResep, LembarBawah } from "@/components/ui";
import { KATEGORI, KATEGORI_LAMA, type Kategori, type ResepKartu } from "@/data/kategori";
import { angka, hitungResep } from "@/lib/hitung";
import { resepDilihat } from "@/lib/jejak-resep";
import { fotoResep } from "@/data/foto-resep";
import { BAHAN_MAP } from "@/data/bahan";
import { ArrowUpDown, Search, X, SlidersHorizontal, Check, Globe, ChevronRight, BookOpen, Heart } from "lucide-react";
import { IkonKulkas } from "@/components/ikon";
import Link from "next/link";
import { Kosong, Tombol } from "@/components/dasar";

/** "Malaysia, Singapura & Thailand" -> ["Malaysia", "Singapura", "Thailand"]; tanpa asal = Indonesia */
const negaraDari = (a?: string) => (a ?? "Indonesia").split(/, | & /);

const FILTER = [
  { k: "mudah", t: "Mudah dibuat" },
  { k: "murah", t: "Harga jual ≤ Rp10rb" },
  { k: "modal", t: "Modal < Rp150rb" },
  { k: "untung", t: "Margin ≥ 50%" },
] as const;

const URUTAN = [
  { k: "bawaan", t: "Bawaan" },
  { k: "untung", t: "Untung terbesar" },
  { k: "margin", t: "Margin tertinggi" },
  { k: "modal", t: "Modal terkecil" },
  { k: "cepat", t: "Paling cepat dibuat" },
] as const;
type Urutan = (typeof URUTAN)[number]["k"];

function DaftarResep({ resep: RESEP, ebook = {} }: { resep: ResepKartu[]; ebook?: Record<string, string> }) {
  const NEGARA = useMemo(
    () => ["Indonesia", ...Array.from(new Set(RESEP.flatMap((r) => (r.asal ? negaraDari(r.asal) : [])))).filter((n) => n !== "Indonesia").sort()],
    [RESEP],
  );
  const { harga } = useAuth();
  const [q, setQ] = useState("");
  const [kat, setKat] = useState<Kategori | "semua">("semua");
  const [f, setF] = useState<Set<string>>(new Set());
  const [asal, setAsal] = useState("semua");
  const [buku, setBuku] = useState<string | null>(null);
  const [lembar, setLembar] = useState(false);
  const [urutan, setUrutan] = useState<Urutan>("bawaan");
  const [dilihat, setDilihat] = useState<ResepKartu[]>([]);
  useEffect(() => {
    const peta = new Map(RESEP.map((r) => [r.slug, r]));
    setDilihat(resepDilihat().flatMap((s) => peta.get(s) ?? []));
  }, [RESEP]);

  // Dari Beranda: /resep?kategori=minuman langsung membuka kategorinya (nama lama tetap dikenali)
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const e = sp.get("ebook");
    if (e && Object.hasOwn(ebook, e)) setBuku(e);
    const cari = sp.get("q"); // dari halaman Cari: "Lihat semua resep"
    if (cari) setQ(cari.slice(0, 80));
    const k = sp.get("kategori");
    if (!k) return;
    if (k in KATEGORI) setKat(k as Kategori);
    else if (KATEGORI_LAMA[k]) setKat(KATEGORI_LAMA[k]);
  }, [ebook]);
  // Chip kategori yang aktif selalu terlihat (digeser ke tengah baris chip)
  const barisKat = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = barisKat.current;
    if (!el) return;
    const geser = () => {
      const aktif = el.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (aktif) el.scrollLeft = aktif.offsetLeft - (el.clientWidth - aktif.offsetWidth) / 2;
    };
    if (el.clientWidth) return geser();
    // Halaman dibuka langsung: isinya masih disembunyikan selama akses diperiksa, jadi tunggu sampai punya lebar
    const ob = new ResizeObserver(() => {
      if (!el.clientWidth) return;
      geser();
      ob.disconnect();
    });
    ob.observe(el);
    return () => ob.disconnect();
  }, [kat]);
  const pilihKat = (k: Kategori | "semua") => {
    setKat(k);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Resep yang sudah punya foto tampil lebih dulu supaya daftar terasa menggugah selera
  const urut = useMemo(() => [...RESEP].sort((a, b) => Number(!fotoResep(a.slug)) - Number(!fotoResep(b.slug))), [RESEP]);

  // Ketikan tampil seketika; daftar menyusul, supaya mengetik tidak tersendat di HP lambat
  const kata = useDeferredValue(q).toLowerCase().trim();
  const perKategori = useMemo(() => {
    const n: Partial<Record<Kategori, number>> = {};
    for (const r of RESEP) n[r.kategori] = (n[r.kategori] ?? 0) + 1;
    return n;
  }, [RESEP]);
  // Teks pencarian tiap resep disiapkan sekali, bukan dirangkai ulang di setiap huruf
  const teksCari = useMemo(() => new Map(RESEP.map((r) => [r.slug, { nama: r.nama.toLowerCase(), asal: (r.asal ?? "Indonesia").toLowerCase(), bahan: r.bahan.map(([k]) => (BAHAN_MAP[k]?.nama ?? k).toLowerCase()) }])), [RESEP]);
  const perluHitung = f.has("modal") || f.has("untung");

  const hasil = useMemo(() => {
    const cocok = urut.filter((r) => {
      if (buku && r.sumber !== buku) return false;
      if (kat !== "semua" && r.kategori !== kat) return false;
      if (asal !== "semua" && !negaraDari(r.asal).includes(asal)) return false;
      if (kata) {
        // Cocok nama/asal, atau memakai bahan itu (mis. "keju" menemukan semua resep berkeju)
        const t = teksCari.get(r.slug)!;
        if (!t.nama.includes(kata) && !t.asal.includes(kata) && !(kata.length >= 3 && t.bahan.some((b) => b.includes(kata)))) return false;
      }
      if (f.has("mudah") && r.kesulitan !== "Mudah") return false;
      if (f.has("murah") && r.hargaJual > 10000) return false;
      if (!perluHitung) return true;
      const h = hitungResep(r, harga);
      if (f.has("modal") && h.totalBelanja >= 150000) return false;
      if (f.has("untung") && h.marginPersen < 50) return false;
      return true;
    });
    // Saat mencari: resep yang namanya cocok tampil lebih dulu, baru yang hanya bahannya cocok
    if (!kata) return cocok;
    const beda = (r: ResepKartu) => Number(!teksCari.get(r.slug)!.nama.includes(kata));
    return [...cocok].sort((a, b) => beda(a) - beda(b));
  }, [urut, kata, teksCari, kat, f, perluHitung, harga, asal, buku]);

  const terurut = useMemo(() => {
    if (urutan === "bawaan") return hasil;
    const nilai = (r: ResepKartu) => {
      if (urutan === "cepat") return r.durasiMenit;
      const h = hitungResep(r, harga);
      return urutan === "untung" ? -h.untungPerPorsi : urutan === "margin" ? -h.marginPersen : h.totalBelanja;
    };
    return hasil.map((r) => ({ r, n: nilai(r) })).sort((a, b) => a.n - b.n).map((x) => x.r);
  }, [hasil, urutan, harga]);

  const toggle = (k: string) => {
    const s = new Set(f);
    if (s.has(k)) s.delete(k);
    else s.add(k);
    setF(s);
  };

  // Tampil bertahap: 20 resep dulu, sisanya dimuat saat digulir ke bawah
  const PER_HALAMAN = 24; // habis dibagi 2, 4, dan 6 kolom
  const [batas, setBatas] = useState(PER_HALAMAN);
  useEffect(() => {
    setBatas(PER_HALAMAN);
  }, [kata, kat, f, asal, buku, urutan]);
  const ujung = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ujung.current;
    if (!el || batas >= hasil.length) return;
    const ob = new IntersectionObserver(([e]) => e.isIntersecting && setBatas((b) => b + PER_HALAMAN), { rootMargin: "600px" });
    ob.observe(el);
    return () => ob.disconnect();
  }, [batas, hasil.length, kat, kata]);

  // "Semua" tanpa pencarian: tampil per jenis (minuman dengan minuman, jajanan dengan jajanan, dst.)
  const perJenis = kat === "semua" && kata === "" && !buku && urutan === "bawaan";
  const kelompok = useMemo(
    () => (Object.keys(KATEGORI) as Kategori[]).map((k) => ({ k, isi: hasil.filter((r) => r.kategori === k) })).filter((g) => g.isi.length > 0),
    [hasil],
  );
  const PER_KELOMPOK = 6; // layar paling lebar 6 kolom, lainnya 4

  const jumlahFilter = f.size + (asal !== "semua" ? 1 : 0);
  const adaFilter = q !== "" || kat !== "semua" || f.size > 0 || asal !== "semua" || !!buku;
  const lepasBuku = () => {
    setBuku(null);
    window.history.replaceState(null, "", "/resep");
  };
  const reset = () => { setQ(""); setKat("semua"); setF(new Set()); setAsal("semua"); lepasBuku(); };

  return (
    <main>
      <Header
        judul="Resep siap jual"
        kanan={
          <span className="flex gap-1.5">
            <Link href="/resep/dari-bahan" aria-label="Cari resep dari bahan di rumah" className="flex min-h-11 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-bold ring-1 ring-garis active:bg-kertas"><IkonKulkas size={18} aria-hidden /><span className="hidden min-[400px]:inline">Bahan di rumah</span></Link>
            <Link href="/favorit" aria-label="Resep favorit" className="grid size-11 place-items-center rounded-full bg-white ring-1 ring-garis active:bg-kertas"><Heart size={19} aria-hidden /></Link>
          </span>
        }
      />
      <div className="sticky top-[max(56px,calc(env(safe-area-inset-top)+52px))] z-20 -mx-4 bg-krem/90 px-4 pb-2 backdrop-blur-md">
        <div className="flex gap-2">
          <label className="relative block flex-1">
            <span className="sr-only">Cari resep</span>
            <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-teks-3" />
            <input type="search" enterKeyHint="search" className="input rounded-full pl-10 pr-10" placeholder="Cari resep atau bahan" value={q} onChange={(e) => setQ(e.target.value)} />
            {q && (
              <button type="button" aria-label="Hapus pencarian" onClick={() => setQ("")} className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-teks-3 hover:bg-black/5">
                <X size={18} />
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={() => setLembar(true)}
            aria-label={`Filter resep${jumlahFilter ? `, ${jumlahFilter} aktif` : ""}`}
            className={`relative grid size-12 shrink-0 place-items-center rounded-full transition active:scale-95 ${jumlahFilter ? "bg-brand-900 text-white" : "bg-white text-tinta ring-1 ring-garis"}`}
          >
            <SlidersHorizontal size={20} />
            {jumlahFilter > 0 && <span className="absolute -top-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-brand-600 text-caption font-extrabold text-white ring-2 ring-krem">{jumlahFilter}</span>}
          </button>
        </div>
        <div ref={barisKat} className="gulir-x relative -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
          <button aria-pressed={kat === "semua"} className={`chip ${kat === "semua" ? "chip-aktif" : ""}`} onClick={() => pilihKat("semua")}>Semua <span className="font-medium">{angka(RESEP.length)}</span></button>
          {(Object.keys(KATEGORI) as Kategori[]).map((k) => (
            <button key={k} aria-pressed={kat === k} className={`chip ${kat === k ? "chip-aktif" : ""}`} onClick={() => pilihKat(k)}>
              {KATEGORI[k].pendek} <span className="font-medium">{perKategori[k] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>
      {jumlahFilter > 0 && (
        <div className="gulir-x -mx-4 mt-1 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Filter aktif">
          {asal !== "semua" && (
            <button onClick={() => setAsal("semua")} className="chip bg-brand-50 text-brand-700 ring-brand-200" aria-label={`Hapus filter ${asal}`}><Globe size={14} />{asal}<X size={14} /></button>
          )}
          {FILTER.filter(({ k }) => f.has(k)).map(({ k, t }) => (
            <button key={k} onClick={() => toggle(k)} className="chip bg-brand-50 text-brand-700 ring-brand-200" aria-label={`Hapus filter ${t}`}>{t}<X size={14} /></button>
          ))}
        </div>
      )}
      <LembarBawah
        buka={lembar}
        tutup={() => setLembar(false)}
        judul="Filter resep"
        kaki={
          <div className="flex gap-2">
            <Tombol varian="kedua" className="flex-1" onClick={() => { setF(new Set()); setAsal("semua"); }} disabled={!jumlahFilter}>Hapus</Tombol>
            <Tombol className="flex-[2]" onClick={() => setLembar(false)} disabled={hasil.length === 0}>{hasil.length ? `Tampilkan ${angka(hasil.length)} resep` : "Tidak ada yang cocok"}</Tombol>
          </div>
        }
      >
        <h3 className="mt-3 text-sm font-bold text-teks-2">Cocok untuk usahamu</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {FILTER.map(({ k, t }) => (
            <button key={k} type="button" aria-pressed={f.has(k)} onClick={() => toggle(k)} className={`flex min-h-12 items-center gap-2 rounded-2xl px-3 text-left text-sm font-bold transition active:scale-[.98] ${f.has(k) ? "bg-brand-600 text-white" : "bg-white shadow-lembut"}`}>
              <span className={`grid size-5 shrink-0 place-items-center rounded-md ${f.has(k) ? "bg-white text-brand-600" : "ring-[1.5px] ring-tinta/25"}`}>{f.has(k) && <Check size={14} strokeWidth={3} />}</span>
              {t}
            </button>
          ))}
        </div>
        <h3 className="mt-5 flex items-center gap-1.5 text-sm font-bold text-teks-2"><Globe size={16} aria-hidden />Asal menu</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {["semua", ...NEGARA].map((n) => (
            <button key={n} type="button" aria-pressed={asal === n} className={`chip ${asal === n ? "chip-aktif" : ""}`} onClick={() => setAsal(n)}>
              {n === "semua" ? "Semua negara" : n}
            </button>
          ))}
        </div>
      </LembarBawah>
      {buku && (
        <div className="mt-2 flex items-center gap-2 rounded-2xl bg-brand-50 px-3 py-2 text-sm ring-1 ring-brand-100">
          <BookOpen size={16} className="shrink-0 text-brand-700" aria-hidden />
          <p className="flex-1">Resep dari <b>{ebook[buku]}</b></p>
          <button onClick={lepasBuku} aria-label="Tampilkan semua resep" className="grid size-11 place-items-center rounded-lg text-teks-3 hover:bg-black/5"><X size={16} /></button>
        </div>
      )}
      <div className="mt-2 flex items-center justify-between text-sm">
        <p className="text-teks-2" aria-live="polite"><b className="text-tinta">{angka(hasil.length)}</b> resep</p>
        <span className="flex items-center gap-1">
        {adaFilter && <button onClick={reset} className="min-h-11 rounded-full px-2 font-bold text-brand-700 active:bg-brand-50">Hapus filter</button>}
          <span className="relative flex items-center">
            <ArrowUpDown size={16} aria-hidden className="pointer-events-none absolute left-3 text-brand-700" />
            <select aria-label="Urutkan resep" value={urutan} onChange={(e) => setUrutan(e.target.value as Urutan)} className="min-h-11 max-w-48 appearance-none [field-sizing:content] truncate rounded-full bg-white pr-3.5 pl-8 text-sm font-bold ring-1 ring-garis">
              {URUTAN.map(({ k, t }) => <option key={k} value={k}>{k === "bawaan" ? "Urutkan" : t}</option>)}
            </select>
          </span>
        </span>
      </div>
      {perJenis && !jumlahFilter && dilihat.length > 0 && (
        <section aria-labelledby="judul-dilihat" className="mt-3">
          <h2 id="judul-dilihat" className="text-base">Terakhir dibuka</h2>
          <ul className="gulir-x -mx-4 mt-2 flex gap-3 overflow-x-auto px-4 pb-1">
            {dilihat.map((r) => (
              <li key={r.slug} className="w-20 shrink-0">
                <Link href={`/resep/${r.slug}`} className="block transition active:scale-95">
                  <FotoResep r={r} className="size-20 rounded-2xl" />
                  <span className="mt-1 line-clamp-2 text-caption font-semibold leading-tight">{r.nama}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {kat !== "semua" && <h2 className="mt-1 text-xl">{KATEGORI[kat].nama}</h2>}
      {perJenis && hasil.length > 0 ? (
        kelompok.map(({ k, isi }, gi) => (
          <section key={k} aria-labelledby={`jenis-${k}`} className="mt-5 first:mt-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id={`jenis-${k}`} className="text-lg leading-tight">{KATEGORI[k].nama} <span className="text-sm font-semibold text-teks-2">({isi.length})</span></h2>
              {isi.length > 4 && (
                <button onClick={() => pilihKat(k)} className="flex min-h-11 shrink-0 items-center gap-0.5 rounded-full pl-2 text-sm font-bold text-brand-700 active:bg-brand-50">
                  Lihat semua<ChevronRight size={16} />
                </button>
              )}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 2xl:grid-cols-6">
              {isi.slice(0, PER_KELOMPOK).map((r, i) => <div key={r.slug} className={i < 4 ? "contents" : "hidden 2xl:contents"}><KartuResep r={r} harga={harga} prioritas={gi === 0 && i < 4} /></div>)}
            </div>
          </section>
        ))
      ) : (
        <>
          <h2 className="sr-only">Daftar resep</h2>
          <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4 2xl:grid-cols-6">
            {terurut.slice(0, batas).map((r, i) => <KartuResep key={r.slug} r={r} harga={harga} prioritas={i < 4} />)}
            {hasil.length === 0 && (
              <div className="col-span-full">
                <Kosong ikon={Search} judul={q ? `Belum ada resep "${q}"` : "Belum ada resep yang cocok"} teks={<>Coba kata lain atau kurangi filternya. Punya bahan di rumah? <Link href="/resep/dari-bahan" className="font-bold text-brand-700 underline">Cari dari bahan</Link>.</>} aksi={<Tombol varian="kedua" onClick={reset}>Lihat semua resep</Tombol>} />
              </div>
            )}
          </div>
          {batas < hasil.length && (
            <div ref={ujung} className="py-4 text-center">
              <Tombol varian="kedua" penuh onClick={() => setBatas((b) => b + PER_HALAMAN)}>
                Tampilkan lebih banyak ({angka(hasil.length - batas)} lagi)
              </Tombol>
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default denganKatalog(DaftarResep, "Resep siap jual");
