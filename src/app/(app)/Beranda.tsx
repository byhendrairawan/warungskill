"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth, useChecklist } from "@/components/AuthProvider";
import { KATEGORI, type Kategori, type ResepKartu } from "@/data/kategori";
import { hitungResep, rupiah } from "@/lib/hitung";
import { fotoResep } from "@/data/foto-resep";
import { FotoResep } from "@/components/ui";
import { ambil } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import { tglLokal } from "@/lib/menu";
import { Store, Palette, Tags, UserRound, Check, ChevronRight, ChevronDown, Search, TrendingUp, TrendingDown, GraduationCap, Bike, Sticker, ShoppingBasket, ShieldCheck, Plus, ClipboardList, Package, Lightbulb, FileBadge } from "lucide-react";
import { bacaTarget } from "@/lib/target";
import { PasangApp } from "@/components/PasangApp";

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

// Pintasan ke alat yang TIDAK ada di menu bawah (Resep, HPP, Jualan, Alat sudah di sana)
const PINTASAN = [
  { href: "/jualan/pesanan", t: "Pesanan PO", icon: ClipboardList },
  { href: "/jualan/stok", t: "Stok bahan", icon: Package },
  { href: "/toko-saya", t: "Toko online", icon: Store },
  { href: "/alat/desain", t: "Desain promosi", icon: Palette },
  { href: "/alat/ide-usaha", t: "Ide usaha", icon: Lightbulb },
  { href: "/alat/izin", t: "Izin usaha", icon: FileBadge },
  { href: "/alat/harga-jual", t: "Harga ojol", icon: Bike },
  { href: "/alat/label", t: "Label kemasan", icon: Sticker },
  { href: "/alat/belanja", t: "Belanja", icon: ShoppingBasket },
  { href: "/harga-bahan", t: "Harga bahan", icon: Tags },
  { href: "/alat/halal", t: "Cek halal", icon: ShieldCheck },
  { href: "/kelas", t: "Kelas", icon: GraduationCap },
];

type Ringkas = { omzet: number; untung: number; porsi: number; untungKemarin: number };

/** Ringkasan jualan hari ini (dibanding kemarin) supaya pemilik langsung tahu usahanya jalan atau tidak */
function HariIni() {
  const [r, setR] = useState<Ringkas | null>(null);
  const [gagal, setGagal] = useState(false);
  const [target, setTarget] = useState(0);
  useEffect(() => {
    setTarget(bacaTarget()?.untung ?? 0);
    const kmrn = new Date();
    kmrn.setDate(kmrn.getDate() - 1);
    const hariIni = tglLokal();
    ambil((sb) => sb.from("penjualan").select("tanggal,jumlah,harga,modal").gte("tanggal", tglLokal(kmrn)).lte("tanggal", hariIni))
      .then((rows) => {
        const x: Ringkas = { omzet: 0, untung: 0, porsi: 0, untungKemarin: 0 };
        ((rows ?? []) as { tanggal: string; jumlah: number; harga: number; modal: number }[]).forEach((p) => {
          const u = p.jumlah * (Number(p.harga) - Number(p.modal));
          if (p.tanggal === hariIni) {
            x.omzet += p.jumlah * Number(p.harga);
            x.untung += u;
            x.porsi += p.jumlah;
          } else x.untungKemarin += u;
        });
        setR(x);
      })
      .catch((e) => {
        laporGalat(e, "beranda:ringkasan");
        setGagal(true);
      });
  }, []);

  const tglTeks = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
  const selisih = r && r.untungKemarin > 0 ? Math.round(((r.untung - r.untungKemarin) / r.untungKemarin) * 100) : null;
  return (
    <section aria-label="Jualan hari ini" className="relative mt-5 overflow-hidden rounded-[24px] bg-brand-900 p-4 text-white shadow-angkat">
      <span aria-hidden className="pointer-events-none absolute -top-16 -right-10 size-44 rounded-full bg-brand-600/35 blur-2xl" />
      <div className="relative flex items-center justify-between">
        <div>
          <p className="text-sm font-bold">Jualan hari ini</p>
          <p className="text-xs text-white/65 first-letter:uppercase">{tglTeks}</p>
        </div>
        <Link href="/jualan/laporan" className="-mr-1 inline-flex min-h-10 items-center gap-0.5 rounded-full px-2 text-xs font-bold text-white/80 active:bg-white/10">
          Laporan<ChevronRight size={14} />
        </Link>
      </div>
      {gagal ? (
        <p className="relative mt-3 text-sm text-white/75">Ringkasan belum bisa dimuat. Catatanmu tetap aman.</p>
      ) : (
        <div className="relative mt-3 grid grid-cols-[1.25fr_1fr] items-end gap-3">
          <div>
            <p className="text-xs text-white/65">Untung bersih</p>
            {r ? <p className="text-[28px] font-extrabold leading-none tracking-tight text-kunyit-400">{rupiah(r.untung)}</p> : <p className="mt-1 h-7 w-32 animate-pulse rounded-lg bg-white/15" />}
            {selisih !== null && r!.porsi > 0 && (
              <p className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${selisih >= 0 ? "bg-untung/30 text-[#9BE3B0]" : "bg-cabai-500/25 text-[#FFB3B5]"}`}>
                {selisih >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {selisih >= 0 ? "+" : ""}{selisih}% dari kemarin
              </p>
            )}
          </div>
          <dl className="space-y-1 text-right text-xs">
            <div><dt className="text-white/65">Uang masuk</dt><dd className="text-sm font-bold">{r ? rupiah(r.omzet) : "…"}</dd></div>
            <div><dt className="text-white/65">Terjual</dt><dd className="text-sm font-bold">{r ? `${r.porsi} porsi` : "…"}</dd></div>
          </dl>
        </div>
      )}
      {r && target > 0 && (
        <Link href="/jualan/target" className="relative mt-3 block">
          <span className="flex justify-between text-[11px] text-white/70"><span>Target {rupiah(target)}</span><span>{r.untung >= target ? "Tercapai!" : `kurang ${rupiah(target - r.untung)}`}</span></span>
          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-kunyit-400" style={{ width: `${Math.min(100, Math.max(0, (r.untung / target) * 100))}%` }} /></span>
        </Link>
      )}
      <Link href="/jualan" className="relative mt-4 flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-white text-sm font-extrabold text-tinta transition active:scale-[.98]">
        <Plus size={18} strokeWidth={2.6} />{r && r.porsi > 0 ? "Tambah catatan jualan" : "Catat jualan hari ini"}
      </Link>
    </section>
  );
}

const KAT_BERANDA = (Object.keys(KATEGORI) as Kategori[]).map((k) => ({ k, t: KATEGORI[k].pendek }));

export default function Beranda({ resep: RESEP }: { resep: ResepKartu[] }) {
  // Resep contoh di hero: angka nyata dari data, bukan janji kosong
  const CONTOH = RESEP.find((r) => r.slug === "risol-mayo-sosis") ?? RESEP[0];
  const { user, profil, harga } = useAuth();
  const { data: cek, toggle } = useChecklist();
  const selesai = LANGKAH.filter((l) => cek[l.k]).length;
  const [semua, setSemua] = useState(false);
  const tampil = semua ? LANGKAH : LANGKAH.filter((l) => !cek[l.k]).slice(0, 3);
  const modalKecil = [...RESEP]
    .filter((r) => fotoResep(r.slug))
    .sort((a, b) => hitungResep(a, harga).totalBelanja - hitungResep(b, harga).totalBelanja)
    .slice(0, 6);
  const hc = hitungResep(CONTOH, harga);
  // Wakil tiap kategori: resep pertama yang sudah berfoto
  const wakil = KAT_BERANDA.map((x) => ({ ...x, r: RESEP.find((r) => r.kategori === x.k && fotoResep(r.slug)) ?? RESEP.find((r) => r.kategori === x.k) })).filter((x) => x.r);

  return (
    <main className="pt-[max(12px,env(safe-area-inset-top))]">
      <header className="mb-3 flex min-h-12 items-center gap-3">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-600 text-lg font-extrabold text-white shadow-[0_4px_12px_rgb(201_74_10/.3)]">
          {(profil?.nama_usaha || profil?.nama || "W").trim()[0]?.toUpperCase()}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="text-xs font-semibold text-tinta/65">{user ? (profil?.nama ? `Halo, ${profil.nama}` : "Halo") : "Selamat datang di"}</p>
          <p className="truncate text-[17px] font-extrabold">
            {profil?.nama_usaha || (
              <>Warung<span className="text-brand-600">Skill</span></>
            )}
          </p>
        </div>
        <Link href={user ? "/akun" : "/masuk"} aria-label={user ? "Akun" : undefined} className={`flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white text-sm font-bold shadow-lembut active:bg-kertas ${user ? "size-11" : "px-4"}`}>
          <UserRound size={20} aria-hidden />{!user && "Masuk"}
        </Link>
      </header>

      <section className="relative h-[232px] overflow-hidden rounded-[28px] bg-brand-900 text-white shadow-angkat">
        <FotoResep r={CONTOH} besar className="absolute inset-0 size-full" />
        <div className="foto-redup" />
        <div className="absolute inset-x-5 bottom-11">
          {user ? (
            <h1 className="text-[26px] leading-[1.12]">Mau jualan apa hari ini?</h1>
          ) : (
            <>
              <h1 className="text-[25px] leading-[1.12]">Jualan dari dapur rumah, dengan hitungan yang jelas.</h1>
              <p className="mt-2 text-[13px] font-semibold text-white/90">
                Contoh {CONTOH.nama}: modal {rupiah(hc.hppPerPorsi)}, jual {rupiah(CONTOH.hargaJual)}, <span className="text-kunyit-400">untung {rupiah(hc.untungPerPorsi)}</span>
              </p>
            </>
          )}
        </div>
      </section>

      <Link href="/resep" className="relative mx-4 -mt-7 flex min-h-[52px] items-center gap-2.5 rounded-full bg-white px-5 text-tinta/70 shadow-angkat active:bg-kertas">
        <Search size={20} />
        <span className="flex-1 text-[15px] font-medium">Cari {RESEP.length} resep siap jual…</span>
      </Link>

      {user ? (
        <HariIni />
      ) : (
        <>
          <div className="mt-4 flex gap-2">
            <Link href="/masuk" className="tombol flex-1">Daftar gratis</Link>
            <Link href="/resep" className="tombol-2 flex-1">Lihat resep</Link>
          </div>
          <Link href="/hpp" className="mt-4 flex items-center gap-3.5 rounded-[20px] bg-brand-100 p-4 active:bg-brand-200">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white"><TrendingUp size={22} /></span>
            <span className="flex-1">
              <span className="block text-[15px] font-extrabold">Hitung modal resepmu sendiri</span>
              <span className="block text-xs text-tinta/75">Tahu harga jual yang pas sebelum mulai jualan</span>
            </span>
            <ChevronRight size={20} className="text-brand-700" />
          </Link>
        </>
      )}

      <PasangApp />

      <section aria-labelledby="judul-kategori" className="mt-6">
        <h2 id="judul-kategori" className="text-lg font-extrabold">Jelajahi menu</h2>
        <nav aria-label="Kategori resep" className="gulir-x -mx-4 mt-2 flex gap-3 overflow-x-auto px-4 pb-1">
          {wakil.map(({ k, t, r }) => (
            <Link key={k} href={`/resep?kategori=${k}`} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5 text-center text-xs font-bold leading-tight">
              <FotoResep r={r!} className="size-[68px] rounded-[22px] shadow-lembut" />
              {t}
            </Link>
          ))}
        </nav>
      </section>

      <section aria-labelledby="judul-pintasan" className="mt-6">
        <h2 id="judul-pintasan" className="text-lg font-extrabold">Alat cepat</h2>
        <nav aria-label="Alat cepat" className="kartu mt-2 grid grid-cols-4 gap-y-1 p-2">
          {PINTASAN.map(({ href, t, icon: Icon }) => (
            <Link key={href} href={href} className="flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl px-1 text-center text-[12px] font-bold leading-tight transition active:scale-95 active:bg-kertas">
              <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Icon size={21} strokeWidth={2} aria-hidden /></span>
              {t}
            </Link>
          ))}
        </nav>
      </section>

      <section className="kartu mt-6 px-4 pt-4 pb-2">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-extrabold">Langkah mulai usaha</h2>
          <p className="text-sm font-semibold text-tinta/70">{selesai} dari {LANGKAH.length}</p>
        </div>
        <div role="progressbar" aria-label="Kemajuan langkah mulai usaha" aria-valuemin={0} aria-valuemax={LANGKAH.length} aria-valuenow={selesai} className="mt-2 flex gap-1">
          {LANGKAH.map((l) => (
            <span key={l.k} className={`h-1.5 flex-1 rounded-full ${cek[l.k] ? "bg-brand-600" : "bg-garis"}`} />
          ))}
        </div>
        {selesai === LANGKAH.length && !semua ? (
          <p className="mt-3 text-sm font-semibold text-untung">Semua langkah selesai. Usahamu sudah jalan, tinggal dijaga konsistensinya.</p>
        ) : (
          <ol className="mt-2 divide-y divide-garis">
            {tampil.map((l) => {
              const i = LANGKAH.indexOf(l);
              return (
                <li key={l.k} className="flex items-center">
                  <button
                    onClick={() => toggle(l.k)}
                    aria-label={`${i + 1}. ${cek[l.k] ? "Batalkan tanda selesai" : "Tandai selesai"}: ${l.t}`}
                    aria-pressed={!!cek[l.k]}
                    className="-ml-2.5 grid size-11 shrink-0 place-items-center rounded-full active:bg-kertas"
                  >
                    <span className={`grid size-6 place-items-center rounded-full ${cek[l.k] ? "bg-brand-600 text-white" : "ring-[1.5px] ring-tinta/30 text-tinta/70"}`}>
                      {cek[l.k] ? <Check size={14} strokeWidth={3} /> : <span className="text-[11px] font-bold">{i + 1}</span>}
                    </span>
                  </button>
                  <Link href={l.href} className={`flex min-h-12 flex-1 items-center justify-between text-[15px] ${cek[l.k] ? "text-tinta/55 line-through" : "font-medium"}`}>
                    {l.t}
                    <ChevronRight size={16} className="text-tinta/40" />
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
        <button onClick={() => setSemua(!semua)} aria-expanded={semua} className="flex min-h-10 items-center gap-1 text-sm font-semibold text-brand-700">
          {semua ? "Tampilkan langkah berikutnya saja" : `Lihat semua ${LANGKAH.length} langkah`}
          <ChevronDown size={16} className={`transition ${semua ? "rotate-180" : ""}`} />
        </button>
      </section>

      <section className="mt-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-lg font-extrabold">Modal paling kecil</h2>
            <p className="text-xs text-tinta/70">Cocok untuk coba jualan pertama</p>
          </div>
          <Link href="/resep" className="-mr-2 inline-flex min-h-11 items-center rounded-full px-2 text-sm font-bold text-brand-700 active:bg-brand-50">Semua resep</Link>
        </div>
        <div className="gulir-x -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
          {modalKecil.map((r) => {
            const h = hitungResep(r, harga);
            return (
              <Link key={r.slug} href={`/resep/${r.slug}`} className="w-52 shrink-0 snap-start">
                <span className="relative block h-36 overflow-hidden rounded-[20px] shadow-lembut">
                  <FotoResep r={r} className="size-full" />
                  <span className="absolute bottom-2 left-2 rounded-2xl bg-white/95 px-2 py-1 text-[13px] font-extrabold text-untung">+{rupiah(h.untungPerPorsi)}/{r.satuan}</span>
                </span>
                <p className="mt-2 line-clamp-2 text-[15px] font-bold leading-tight">{r.nama}</p>
                <p className="mt-0.5 text-xs text-tinta/70">Modal awal {rupiah(h.totalBelanja)}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <p className="mt-6 text-center text-xs text-tinta/65">
        Angka adalah perkiraan dari harga bahan rata-rata. Sesuaikan dengan harga di daerahmu.
      </p>
    </main>
  );
}
