"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth, useChecklist } from "@/components/AuthProvider";
import type { Kategori, ResepKartu } from "@/data/kategori";
import { angka, hitungResep, rupiah } from "@/lib/hitung";
import { hurufDepan } from "@/lib/nama";
import { IkonBukuKasbon, IkonHitungHpp, IkonKelas, IkonKeranjangPasar, IkonNotaPesanan, IkonOjol, IkonPoster, IkonTokoPonsel, IkonToples } from "@/components/ikon";
import { AngkaMuat } from "@/components/AngkaMuat";
import { FotoResep } from "@/components/ui";
import { ambilSemua } from "@/lib/db";
import { ingat, simpanIngatan } from "@/lib/ingat";
import { laporGalat } from "@/lib/lapor";
import { tglLokal } from "@/lib/menu";
import { UserRound, Check, ChevronRight, ChevronDown, Search, TrendingUp, Plus } from "lucide-react";
import { bacaTarget } from "@/lib/target";
import { PerluDikerjakan } from "./PerluDikerjakan";
import { PasangApp } from "@/components/PasangApp";
import { Tombol } from "@/components/dasar";

const LANGKAH = [
  { k: "pilih-menu", t: "Pilih menu andalan", href: "/resep" },
  { k: "hitung-hpp", t: "Hitung HPP & harga jual", href: "/hpp" },
  { k: "belanja", t: "Belanja bahan sesuai daftar", href: "/resep" },
  { k: "masak-coba", t: "Masak percobaan pertama", href: "/resep" },
  { k: "tes-rasa", t: "Minta 10 orang mencicipi & catat masukan", href: "/alat/mentor" },
  { k: "promosi", t: "Bikin desain promosi", href: "/alat/desain" },
  { k: "toko", t: "Buka toko online", href: "/toko-saya" },
  { k: "pesanan", t: "Terima pesanan pertama & catat jualan", href: "/jualan" },
];

// Peluncur: alat yang TIDAK ada di menu bawah (Resep, HPP, Jualan, Alat sudah di sana)
const PELUNCUR = [
  { href: "/jualan/pesanan", t: "Pesanan", icon: IkonNotaPesanan },
  { href: "/jualan/kasbon", t: "Kasbon", icon: IkonBukuKasbon },
  { href: "/jualan/stok", t: "Stok", icon: IkonToples },
  { href: "/toko-saya", t: "Toko", icon: IkonTokoPonsel },
  { href: "/alat/desain", t: "Promosi", icon: IkonPoster },
  { href: "/alat/harga-jual", t: "Harga ojol", icon: IkonOjol },
  { href: "/alat/belanja", t: "Belanja", icon: IkonKeranjangPasar },
  { href: "/kelas", t: "Kelas", icon: IkonKelas },
];

type Hari = { tgl: string; omzet: number; untung: number; porsi: number };
const KOSONG_HARI = { omzet: 0, untung: 0, porsi: 0 };

const namaHari = (t: string) => new Date(`${t}T00:00`).toLocaleDateString("id-ID", { weekday: "short" });

/** Ringkasan jualan hari ini (dibanding kemarin) supaya pemilik langsung tahu usahanya jalan atau tidak */
function HariIni() {
  const { user } = useAuth();
  const uid = user?.id;
  const [hari, setHari] = useState<Hari[] | null>(() => ingat<Hari[]>(uid, "beranda:7-hari"));
  const [gagal, setGagal] = useState(false);
  const [target, setTarget] = useState(0);
  // Muat ulang saat transaksi yang tertahan sudah terkirim, dan saat app dibuka lagi (bisa sudah berganti hari)
  const [segar, setSegar] = useState(0);
  const dimuat = useRef(0);
  useEffect(() => {
    const lagi = () => setSegar((n) => n + 1);
    const kembali = () => {
      if (document.visibilityState === "visible" && Date.now() - dimuat.current > 60_000) lagi();
    };
    window.addEventListener("ws:jualan-terkirim", lagi);
    document.addEventListener("visibilitychange", kembali);
    return () => {
      window.removeEventListener("ws:jualan-terkirim", lagi);
      document.removeEventListener("visibilitychange", kembali);
    };
  }, []);
  useEffect(() => {
    let batal = false;
    dimuat.current = Date.now();
    setTarget(bacaTarget()?.untung ?? 0);
    const d: Hari[] = Array.from({ length: 7 }, (_, i) => {
      const t = new Date();
      t.setDate(t.getDate() - (6 - i));
      return { tgl: tglLokal(t), ...KOSONG_HARI };
    });
    ambilSemua<{ tanggal: string; jumlah: number; harga: number; modal: number }>((sb) => sb.from("penjualan").select("tanggal,jumlah,harga,modal").gte("tanggal", d[0].tgl).lte("tanggal", d[6].tgl).order("tanggal").order("id"))
      .then((rows) => {
        if (batal) return;
        setGagal(false);
        const peta = new Map(d.map((x) => [x.tgl, x]));
        for (const p of rows) {
          const x = peta.get(p.tanggal);
          if (!x) continue;
          x.omzet += p.jumlah * Number(p.harga);
          x.untung += p.jumlah * (Number(p.harga) - Number(p.modal));
          x.porsi += p.jumlah;
        }
        setHari(d);
        simpanIngatan(uid, "beranda:7-hari", d);
      })
      .catch((e) => {
        laporGalat(e, "beranda:ringkasan");
        if (!batal) setGagal(true);
      });
    return () => {
      batal = true;
    };
  }, [uid, segar]);
  // Data yang diingat bisa berasal dari kemarin (app dibiarkan terbuka): cocokkan lewat tanggal, bukan urutan
  const kemarin = new Date();
  kemarin.setDate(kemarin.getDate() - 1);
  const cariHari = (t: string) => hari?.find((x) => x.tgl === t) ?? { tgl: t, ...KOSONG_HARI };
  const r = hari ? { ...cariHari(tglLokal()), untungKemarin: cariHari(tglLokal(kemarin)).untung } : null;
  const maks = Math.max(0, ...(hari ?? []).map((h) => h.omzet));

  const tglTeks = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
  // Hari ini belum selesai, jadi "-96% dari kemarin" di pagi hari menyesatkan. Tampilkan angka kemarin apa adanya,
  // dan beri tanda hijau begitu untung hari ini sudah melewatinya.
  const lewatKemarin = !!r && r.untungKemarin > 0 && r.untung > r.untungKemarin;
  return (
    <section aria-label="Jualan hari ini" className="relative mt-2 overflow-hidden rounded-3xl bg-brand-900 p-4 text-white shadow-angkat">
      <div className="relative flex items-center justify-between">
        <div>
          <p className="text-sm font-bold">Jualan hari ini</p>
          <p className="text-caption text-white/70 first-letter:uppercase">{tglTeks}</p>
        </div>
        <Link href="/jualan/laporan" className="-mr-1 inline-flex min-h-11 items-center gap-0.5 rounded-full px-2 text-caption font-bold text-white/85 active:bg-white/10">
          Laporan<ChevronRight size={14} />
        </Link>
      </div>
      {gagal && !r ? (
        <p className="relative mt-3 text-sm text-white/75">Ringkasan belum bisa dimuat. Catatanmu tetap aman.</p>
      ) : (
        <div className="relative mt-3 grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-end gap-3">
          <div>
            <p className="text-caption text-white/70">Untung hari ini</p>
            {r ? <p className="text-angka font-extrabold leading-none tracking-tight text-kunyit-400"><AngkaMuat teks={rupiah(r.untung)} maks={1.5} /></p> : <p className="mt-1 h-7 w-32 animate-pulse rounded-lg bg-white/15" />}
            {r && r.untungKemarin > 0 && (
              lewatKemarin ? (
                <p className="mt-1.5 inline-flex items-center gap-1 rounded-xl bg-untung/30 px-2 py-0.5 text-caption font-bold text-[#9BE3B0]">
                  <TrendingUp size={12} aria-hidden className="shrink-0" /><span className="min-w-0 [overflow-wrap:anywhere]">Sudah melewati kemarin ({rupiah(r.untungKemarin)})</span>
                </p>
              ) : (
                <p className="mt-1.5 text-caption text-white/70">Kemarin {rupiah(r.untungKemarin)}</p>
              )
            )}
          </div>
          <dl className="space-y-1 text-right text-caption">
            <div><dt className="text-white/70">Uang masuk</dt><dd className="text-sm font-bold">{r ? <AngkaMuat teks={rupiah(r.omzet)} maks={0.875} /> : "…"}</dd></div>
            <div><dt className="text-white/70">Terjual</dt><dd className="text-sm font-bold">{r ? `${angka(r.porsi)} porsi` : "…"}</dd></div>
          </dl>
        </div>
      )}
      {hari && maks > 0 && (
        <div role="img" aria-label={`Uang masuk 7 hari terakhir: ${hari.map((h) => `${namaHari(h.tgl)} ${rupiah(h.omzet)}`).join(", ")}`} className="mt-4 flex h-16 gap-[6px]">
          {hari.map((h) => {
            const ini = h.tgl === tglLokal();
            return (
              <span key={h.tgl} title={`${namaHari(h.tgl)}: ${rupiah(h.omzet)}`} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <span className="flex w-full flex-1 items-end border-b border-white/20"><span className={`mx-auto block w-full max-w-6 rounded-t-[4px] ${ini ? "bg-kunyit-400" : "bg-white/35"}`} style={{ height: h.omzet > 0 ? `max(3px, ${(h.omzet / maks) * 100}%)` : 0 }} /></span>
                <span className={`text-[length:min(.75rem,3.75vw)] leading-none ${ini ? "font-bold text-white" : "text-white/70"}`}>{namaHari(h.tgl)}</span>
              </span>
            );
          })}
        </div>
      )}
      {r && target > 0 && (
        <Link href="/jualan/target" className="relative mt-3 block">
          <span className="flex justify-between text-caption text-white/70"><span>Target {rupiah(target)}</span><span>{r.untung >= target ? "Tercapai!" : `kurang ${rupiah(target - r.untung)}`}</span></span>
          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-kunyit-400" style={{ width: `${Math.min(100, Math.max(0, (r.untung / target) * 100))}%` }} /></span>
        </Link>
      )}
      <Link href="/jualan" className="relative mt-4 flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-white text-sm font-extrabold text-tinta transition active:scale-[.98]">
        <Plus size={18} strokeWidth={2.6} />{r && r.porsi > 0 ? "Tambah catatan jualan" : "Catat jualan hari ini"}
      </Link>
    </section>
  );
}


type Wakil = { k: Kategori; t: string; r: ResepKartu };

export default function Beranda({ contoh: CONTOH, modalKecil: calon, wakil, jumlah }: { contoh: ResepKartu; modalKecil: ResepKartu[]; wakil: Wakil[]; jumlah: number }) {
  // Resep contoh di hero: angka nyata dari data, bukan janji kosong
  const { user, profil, harga } = useAuth();
  const { data: cek, toggle } = useChecklist();
  const selesai = LANGKAH.filter((l) => cek[l.k]).length;
  const [semua, setSemua] = useState(false);
  const tampil = semua ? LANGKAH : LANGKAH.filter((l) => !cek[l.k]).slice(0, 3);
  const modalKecil = useMemo(
    () => calon.map((r) => ({ r, h: hitungResep(r, harga) })).sort((a, b) => a.h.totalBelanja - b.h.totalBelanja).slice(0, 6),
    [calon, harga],
  );
  const hc = hitungResep(CONTOH, harga);

  return (
    <main className="pt-[max(12px,env(safe-area-inset-top))]">
      <header className="mb-3 flex min-h-12 items-center gap-3">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-600 text-lg font-extrabold text-white">
          {hurufDepan(profil?.nama_usaha || profil?.nama || "W")}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-caption font-semibold text-teks-3">{user ? (profil?.nama ? `Halo, ${profil.nama}` : "Halo") : "Selamat datang di"}</p>
          <p className="truncate text-lg font-extrabold">
            {profil?.nama_usaha || (
              <>Warung<span className="text-brand-600">Skill</span></>
            )}
          </p>
        </div>
        <Link href={user ? "/akun" : "/masuk"} aria-label={user ? "Akun" : undefined} className={`flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white text-sm font-bold ring-1 ring-garis active:bg-kertas ${user ? "size-11" : "px-4"}`}>
          <UserRound size={20} aria-hidden />{!user && "Masuk"}
        </Link>
      </header>

      {/* Layar lebar: ringkasan di kiri dan langkah usaha di kanan sama tinggi, lalu alat dan kategori selebar halaman; urutan di HP tidak berubah */}
      <div className="lg:grid lg:grid-cols-2 lg:gap-x-6">
      <div className="lg:col-start-1 lg:row-start-1">
      {user ? (
        <>
          {/* Pemilik usaha membuka app untuk mencatat & melihat jualan: ringkasan hari ini paling atas */}
          <h1 className="sr-only">Beranda {profil?.nama_usaha || "WarungSkill"}</h1>
          <HariIni />
          <PerluDikerjakan />
          <Link href="/cari" className="mt-4 flex min-h-[52px] items-center gap-2.5 rounded-full bg-white px-5 text-teks-2 ring-1 ring-garis active:bg-kertas">
            <Search size={20} aria-hidden />
            <span className="flex-1 text-base font-medium">Cari resep, alat, pelanggan</span>
          </Link>
        </>
      ) : (
        <>
          <section className="relative h-[232px] overflow-hidden rounded-3xl bg-brand-900 text-white shadow-angkat">
            <FotoResep r={CONTOH} besar className="absolute inset-0 size-full" />
            <div className="foto-redup" />
            <div className="absolute inset-x-5 bottom-11">
              <h1 className="text-2xl leading-[1.12]">Jualan dari dapur rumah, dengan hitungan yang jelas.</h1>
              <p className="mt-2 text-sm font-semibold text-white/90">
                Contoh {CONTOH.nama}: modal {rupiah(hc.hppPerPorsi)}, jual {rupiah(CONTOH.hargaJual)}, <span className="text-kunyit-400">untung {rupiah(hc.untungPerPorsi)}</span>
              </p>
            </div>
          </section>
          <Link href="/resep" className="relative mx-4 -mt-7 flex min-h-[52px] items-center gap-2.5 rounded-full bg-white px-5 text-teks-2 shadow-angkat active:bg-kertas">
            <Search size={20} aria-hidden />
            <span className="flex-1 text-base font-medium">Cari {angka(jumlah)} resep siap jual…</span>
          </Link>
          <div className="mt-4 flex gap-2">
            <Tombol href="/masuk?mode=masuk" className="flex-1">Masuk</Tombol>
            <Tombol href="/resep" varian="kedua" className="flex-1">Lihat resep</Tombol>
          </div>
          <Link href="/hpp" className="mt-4 flex items-center gap-3.5 rounded-2xl bg-brand-100 p-4 active:bg-brand-200">
            <IkonHitungHpp size={30} className="shrink-0 text-brand-700" aria-hidden />
            <span className="flex-1">
              <span className="block text-base font-extrabold">Hitung modal resepmu sendiri</span>
              <span className="block text-caption text-teks-2">Tahu harga jual yang pas sebelum mulai jualan</span>
            </span>
            <ChevronRight size={20} className="text-brand-700" aria-hidden />
          </Link>
        </>
      )}

      <PasangApp />
      </div>

      <section aria-labelledby="judul-pintasan" className="mt-6 lg:col-span-2 lg:row-start-2">
        <div className="flex items-center justify-between">
          <h2 id="judul-pintasan" className="text-lg font-extrabold">Alat</h2>
          <Link href="/alat" className="-mr-2 inline-flex min-h-11 items-center rounded-full px-2 text-sm font-bold text-brand-700 active:bg-brand-50">Semua alat</Link>
        </div>
        <nav aria-label="Alat" className="kartu grid grid-cols-4 gap-y-1 px-1 py-2 lg:grid-cols-8">
          {PELUNCUR.map(({ href, t, icon: Icon }) => (
            <Link key={href} href={href} className="flex min-h-[76px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl px-0.5 text-center text-[length:min(.8125rem,3.9vw)] leading-tight font-bold transition-transform active:scale-95 active:bg-kertas">
              <Icon size={32} strokeWidth={1.8} className="shrink-0 text-brand-700" aria-hidden />
              {t}
            </Link>
          ))}
        </nav>
      </section>

      <section aria-labelledby="judul-kategori" className="mt-6 lg:col-span-2 lg:row-start-3">
        <h2 id="judul-kategori" className="text-lg font-extrabold">Resep per kategori</h2>
        <nav aria-label="Kategori resep" className="gulir-x -mx-4 mt-2 flex gap-3 overflow-x-auto px-4 pb-1 lg:grid lg:auto-cols-fr lg:grid-flow-col">
          {wakil.map(({ k, t, r }) => (
            <Link key={k} href={`/resep?kategori=${k}`} className="flex w-[4.5rem] shrink-0 flex-col lg:w-auto items-center gap-1.5 text-center text-caption font-bold leading-tight">
              <FotoResep r={r!} className="size-[68px] rounded-3xl shadow-lembut lg:h-24 lg:w-full xl:h-28" />
              {t}
            </Link>
          ))}
        </nav>
      </section>

      <section className="kartu mt-6 px-4 pt-4 pb-2 lg:col-start-2 lg:row-start-1 lg:mt-2 lg:flex lg:flex-col">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-extrabold">Langkah mulai usaha</h2>
          <p className="text-sm font-semibold text-teks-2">{selesai} dari {LANGKAH.length}</p>
        </div>
        <div role="progressbar" aria-label="Kemajuan langkah mulai usaha" aria-valuemin={0} aria-valuemax={LANGKAH.length} aria-valuenow={selesai} className="mt-2 flex gap-1">
          {LANGKAH.map((l) => (
            <span key={l.k} className={`h-1.5 flex-1 rounded-full ${cek[l.k] ? "bg-brand-600" : "bg-garis"}`} />
          ))}
        </div>
        {selesai === LANGKAH.length && !semua && <p className="mt-3 text-sm font-semibold text-sukses">Semua langkah selesai. Usahamu sudah jalan.</p>}
          {/* HP: 3 langkah berikutnya. Layar lebar: semua langkah, supaya kartunya setinggi kolom kiri */}
          <ol className="mt-2 lg:flex lg:flex-1 lg:flex-col">
            {LANGKAH.map((l) => {
              const i = LANGKAH.indexOf(l);
              return (
                <li key={l.k} className={`items-center border-t border-garis lg:flex lg:flex-1 lg:first:border-t-0 ${!tampil.includes(l) ? "hidden" : l === tampil[0] ? "flex max-lg:border-t-0" : "flex"}`}>
                  <button
                    onClick={() => toggle(l.k)}
                    aria-label={`${i + 1}. ${cek[l.k] ? "Batalkan tanda selesai" : "Tandai selesai"}: ${l.t}`}
                    aria-pressed={!!cek[l.k]}
                    className="-ml-2.5 grid size-11 shrink-0 place-items-center rounded-full active:bg-kertas"
                  >
                    <span className={`grid size-6 place-items-center rounded-full ${cek[l.k] ? "bg-brand-600 text-white" : "ring-[1.5px] ring-tinta/30 text-teks-2"}`}>
                      {cek[l.k] ? <Check size={14} strokeWidth={3} /> : <span className="text-caption font-bold">{i + 1}</span>}
                    </span>
                  </button>
                  <Link href={l.href} className={`flex min-h-12 flex-1 items-center justify-between text-base ${cek[l.k] ? "text-teks-3 line-through" : "font-medium"}`}>
                    {l.t}
                    <ChevronRight size={16} className="text-teks-3" />
                  </Link>
                </li>
              );
            })}
          </ol>
        <button onClick={() => setSemua(!semua)} aria-expanded={semua} className="flex min-h-11 lg:hidden items-center gap-1 text-sm font-semibold text-brand-700">
          {semua ? "Tampilkan langkah berikutnya saja" : `Lihat semua ${LANGKAH.length} langkah`}
          <ChevronDown size={16} className={`transition ${semua ? "rotate-180" : ""}`} />
        </button>
      </section>
      </div>

      <section className="mt-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-lg font-extrabold">Modal paling kecil</h2>
            <p className="text-caption text-teks-2">Cocok untuk coba jualan pertama</p>
          </div>
          <Link href="/resep" className="-mr-2 inline-flex min-h-11 items-center rounded-full px-2 text-sm font-bold text-brand-700 active:bg-brand-50">Semua resep</Link>
        </div>
        <div className="gulir-x -mx-4 mt-3 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-y-5 lg:overflow-visible lg:px-0 xl:grid-cols-6">
          {modalKecil.map(({ r, h }) => {
            return (
              <Link key={r.slug} href={`/resep/${r.slug}`} className="w-52 shrink-0 snap-start lg:w-auto">
                <span className="relative block h-36 overflow-hidden rounded-2xl shadow-lembut">
                  <FotoResep r={r} className="size-full" />
                  <span className="absolute bottom-2 left-2 rounded-2xl bg-white/95 px-2 py-1 text-sm font-extrabold whitespace-nowrap text-sukses">+{rupiah(h.untungPerPorsi)}/{r.satuan}</span>
                </span>
                <p className="mt-2 line-clamp-2 text-base font-bold leading-tight">{r.nama}</p>
                <p className="mt-0.5 text-caption text-teks-2">Modal awal {rupiah(h.totalBelanja)}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <p className="mt-6 text-center text-caption text-teks-3">
        Angka adalah perkiraan dari harga bahan rata-rata. Sesuaikan dengan harga di daerahmu.
      </p>
    </main>
  );
}
