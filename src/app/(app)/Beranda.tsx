"use client";
import Link from "next/link";
import { useState } from "react";
import { useAuth, useChecklist } from "@/components/AuthProvider";
import { KATEGORI, type Kategori, type ResepKartu } from "@/data/kategori";
import { hitungResep, rupiah } from "@/lib/hitung";
import { fotoResep } from "@/data/foto-resep";
import { FotoResep } from "@/components/ui";
import { BookOpen, Calculator, Store, Wallet, Sparkles, Palette, Tags, UserCircle2, Check, ChevronRight, ChevronDown, Search, TrendingUp, GraduationCap } from "lucide-react";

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

const ALAT = [
  { href: "/resep", t: "Resep", icon: BookOpen },
  { href: "/hpp", t: "Hitung HPP", icon: Calculator },
  { href: "/jualan", t: "Catat jualan", icon: Wallet },
  { href: "/toko-saya", t: "Toko online", icon: Store },
  { href: "/alat/desain", t: "Desain promosi", icon: Palette },
  { href: "/alat", t: "Asisten AI", icon: Sparkles },
];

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
    <main className="pt-3">
      <section className="relative -mx-1 h-[300px] overflow-hidden rounded-[28px] bg-brand-900 text-white shadow-angkat">
        <FotoResep r={CONTOH} besar className="absolute inset-0 size-full" />
        <div className="foto-redup" />
        <div className="absolute inset-x-4 top-4 flex items-center justify-between">
          <p className="rounded-full bg-white/95 px-3.5 py-2 text-sm font-extrabold text-tinta">
            {profil?.nama_usaha || (
              <>Warung<span className="text-brand-600">Skill</span></>
            )}
          </p>
          <Link href={user ? "/akun" : "/masuk"} className="flex min-h-11 items-center gap-1.5 rounded-full bg-white/95 px-3.5 text-sm font-bold text-tinta active:bg-white">
            <UserCircle2 size={18} /> {user ? "Akun" : "Masuk"}
          </Link>
        </div>
        <div className="absolute inset-x-5 bottom-11">
          {user ? (
            <>
              <p className="text-sm font-semibold text-white/90">{profil?.nama ? `Halo, ${profil.nama}` : "Halo"}</p>
              <h1 className="mt-1 text-[28px] leading-[1.12]">Mau jualan apa hari ini?</h1>
            </>
          ) : (
            <>
              <h1 className="text-[27px] leading-[1.12]">Jualan dari dapur rumah, dengan hitungan yang jelas.</h1>
              <p className="mt-2 text-[13px] font-semibold text-white/90">
                Contoh {CONTOH.nama}: modal {rupiah(hc.hppPerPorsi)}, jual {rupiah(CONTOH.hargaJual)}, <span className="text-kunyit-400">untung {rupiah(hc.untungPerPorsi)}</span>
              </p>
            </>
          )}
        </div>
      </section>

      <Link href="/resep" className="relative mx-4 -mt-7 flex min-h-[52px] items-center gap-2.5 rounded-full bg-white px-5 text-tinta/70 shadow-angkat active:bg-kertas">
        <Search size={20} />
        <span className="text-[15px] font-medium">Cari {RESEP.length} resep siap jual…</span>
      </Link>

      {!user && (
        <div className="mt-4 flex gap-2">
          <Link href="/masuk" className="tombol flex-1">Daftar gratis</Link>
          <Link href="/resep" className="tombol-2 flex-1">Lihat resep</Link>
        </div>
      )}

      <nav aria-label="Kategori resep" className="gulir-x -mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-1">
        {wakil.map(({ k, t, r }) => (
          <Link key={k} href={`/resep?kategori=${k}`} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center text-xs font-bold">
            <FotoResep r={r!} className="size-16 rounded-full border-[3px] border-white shadow-lembut" />
            {t}
          </Link>
        ))}
      </nav>

      <Link href={user ? "/jualan" : "/hpp"} className="mt-5 flex items-center gap-3.5 rounded-[20px] bg-brand-100 p-4 active:bg-brand-200">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-600 text-white"><TrendingUp size={22} /></span>
        <span className="flex-1">
          <span className="block text-[15px] font-extrabold">{user ? "Catat jualan hari ini" : "Hitung modal resepmu sendiri"}</span>
          <span className="block text-xs text-tinta/75">{user ? "Lihat untung harianmu langsung terhitung" : "Tahu harga jual yang pas sebelum mulai jualan"}</span>
        </span>
        <ChevronRight size={20} className="text-brand-700" />
      </Link>

      <nav aria-label="Pintasan" className="mt-4 grid grid-cols-3 gap-2.5">
        {ALAT.map(({ href, t, icon: Icon }) => (
          <Link key={href} href={href} className="kartu kartu-tekan flex flex-col items-center gap-2 px-2 py-3.5 text-center text-[13px] font-bold">
            <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Icon size={22} strokeWidth={2} /></span>
            {t}
          </Link>
        ))}
      </nav>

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

      <Link href="/kelas" className="kartu kartu-tekan mt-5 flex items-center gap-3 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><GraduationCap size={22} strokeWidth={2} /></span>
        <div className="flex-1">
          <p className="font-bold">Kelas & materi</p>
          <p className="text-xs text-tinta/70">Video kursus, ebook, dan panduan bisnis kuliner dari WarungSkill.</p>
        </div>
        <ChevronRight size={18} className="text-tinta/40" />
      </Link>

      <Link href="/harga-bahan" className="kartu kartu-tekan mt-5 flex items-center gap-3 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Tags size={22} strokeWidth={2} /></span>
        <div className="flex-1">
          <p className="font-bold">Harga bahan di kotamu</p>
          <p className="text-xs text-tinta/70">Ubah sesuai pasar terdekat, semua hitungan resep ikut menyesuaikan.</p>
        </div>
        <ChevronRight size={18} className="text-tinta/40" />
      </Link>

      <p className="mt-6 text-center text-xs text-tinta/65">
        Angka adalah perkiraan dari harga bahan rata-rata. Sesuaikan dengan harga di daerahmu.
      </p>
    </main>
  );
}
