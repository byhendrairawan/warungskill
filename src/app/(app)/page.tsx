"use client";
import Link from "next/link";
import { useState } from "react";
import { useAuth, useChecklist } from "@/components/AuthProvider";
import { RESEP, RESEP_MAP } from "@/data/resep";
import { hitungResep, rupiah } from "@/lib/hitung";
import { fotoResep } from "@/data/foto-resep";
import { FotoResep } from "@/components/ui";
import { BookOpen, Calculator, Store, Wallet, Sparkles, Palette, Tags, UserCircle2, Check, ChevronRight, ChevronDown, Search } from "lucide-react";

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

// Resep contoh di hero: angka nyata dari data, bukan janji kosong
const CONTOH = RESEP_MAP["risol-mayo-sosis"] ?? RESEP[0];

export default function Beranda() {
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

  return (
    <main className="pt-3">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-tinta/65">{profil?.nama ? `Halo, ${profil.nama}` : "Dapur rumah jadi usaha"}</p>
          <p className="judul text-xl font-extrabold leading-tight">
            {profil?.nama_usaha || (
              <>Warung<span className="text-brand-600">Skill</span></>
            )}
          </p>
        </div>
        <Link href={user ? "/akun" : "/masuk"} className="flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ring-1 ring-tinta/20 active:bg-kertas">
          <UserCircle2 size={18} /> {user ? "Akun" : "Masuk"}
        </Link>
      </div>

      <Link href="/resep" className="mb-4 flex min-h-12 items-center gap-2 rounded-xl border border-black/10 bg-white px-3 text-tinta/55 active:bg-black/5">
        <Search size={18} />
        <span className="text-base">Cari resep, mis. cireng, es teh…</span>
      </Link>

      {!user && (
        <section className="-mx-4 mb-5 overflow-hidden bg-brand-900 text-krem">
          <div className="relative h-44">
            <FotoResep r={CONTOH} besar className="absolute inset-0 size-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/30 to-transparent" />
          </div>
          <div className="-mt-10 relative px-4 pb-5">
            <h1 className="text-[28px] font-extrabold leading-[1.1]">Jualan dari dapur rumah, dengan hitungan yang jelas.</h1>
            <div className="mt-4 rounded-xl bg-krem/10 p-3 text-sm ring-1 ring-krem/15">
              <p className="text-krem/75">Contoh: {CONTOH.nama}, per {CONTOH.satuan}</p>
              <div className="mt-1 flex items-baseline justify-between gap-2 font-semibold">
                <span>Modal {rupiah(hc.hppPerPorsi)}</span>
                <span>Jual {rupiah(CONTOH.hargaJual)}</span>
                <span className="text-kunyit-400">Untung {rupiah(hc.untungPerPorsi)}</span>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Link href="/masuk" className="tombol flex-1 bg-kunyit-400 text-brand-900 hover:bg-kunyit-500">Daftar gratis</Link>
              <Link href="/resep" className="tombol flex-1 bg-transparent ring-1 ring-krem/40 hover:bg-krem/10">Lihat {RESEP.length} resep</Link>
            </div>
          </div>
        </section>
      )}

      <Link href="/resep" className="flex min-h-12 items-center gap-2 rounded-xl border border-garis bg-white px-3 text-tinta/55 active:bg-kertas">
        <Search size={18} />
        <span className="text-base">Cari resep, mis. cireng, es teh…</span>
      </Link>

      <nav aria-label="Pintasan" className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-garis ring-1 ring-garis">
        {ALAT.map(({ href, t, icon: Icon }) => (
          <Link key={href} href={href} className="flex flex-col items-center gap-1.5 bg-white px-2 py-3.5 text-center text-[13px] font-semibold active:bg-kertas">
            <Icon size={22} strokeWidth={1.75} className="text-brand-700" />
            {t}
          </Link>
        ))}
      </nav>

      <section className="mt-6">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold">Langkah mulai usaha</h2>
          <p className="text-sm font-semibold text-tinta/70">{selesai} dari {LANGKAH.length}</p>
        </div>
        <div role="progressbar" aria-label="Kemajuan langkah mulai usaha" aria-valuemin={0} aria-valuemax={LANGKAH.length} aria-valuenow={selesai} className="mt-2 flex gap-1">
          {LANGKAH.map((l) => (
            <span key={l.k} className={`h-1.5 flex-1 rounded-full ${cek[l.k] ? "bg-brand-600" : "bg-garis"}`} />
          ))}
        </div>
        {selesai === LANGKAH.length && !semua ? (
          <p className="mt-3 text-sm font-semibold text-brand-700">Semua langkah selesai. Usahamu sudah jalan, tinggal dijaga konsistensinya.</p>
        ) : (
          <ol className="mt-2 divide-y divide-garis">
            {tampil.map((l) => {
              const i = LANGKAH.indexOf(l);
              return (
                <li key={l.k} className="flex items-center">
                  <button
                    onClick={() => toggle(l.k)}
                    aria-label={`${cek[l.k] ? "Tandai belum" : "Tandai selesai"}: ${l.t}`}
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
            <h2 className="text-lg font-bold">Modal paling kecil</h2>
            <p className="text-xs text-tinta/70">Cocok untuk coba jualan pertama</p>
          </div>
          <Link href="/resep" className="py-2 text-sm font-semibold text-brand-700">Semua resep</Link>
        </div>
        <div className="gulir-x -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
          {modalKecil.map((r) => {
            const h = hitungResep(r, harga);
            return (
              <Link key={r.slug} href={`/resep/${r.slug}`} className="w-40 shrink-0 snap-start">
                <FotoResep r={r} className="aspect-square w-full rounded-xl" />
                <p className="mt-2 line-clamp-2 text-sm font-bold leading-tight">{r.nama}</p>
                <p className="mt-0.5 text-xs text-tinta/70">Modal awal {rupiah(h.totalBelanja)}</p>
                <p className="text-xs font-bold text-brand-700">+{rupiah(h.untungPerPorsi)}/{r.satuan}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <Link href="/harga-bahan" className="mt-5 flex items-center gap-3 border-y border-garis py-4 active:bg-kertas">
        <Tags size={20} strokeWidth={1.75} className="text-brand-700" />
        <div className="flex-1">
          <p className="font-bold">Harga bahan di kotamu</p>
          <p className="text-xs text-tinta/70">Ubah sesuai pasar terdekat, semua hitungan resep ikut menyesuaikan.</p>
        </div>
        <ChevronRight size={18} className="text-tinta/55" />
      </Link>

      <p className="mt-6 text-center text-xs text-tinta/65">
        Angka adalah perkiraan dari harga bahan rata-rata. Sesuaikan dengan harga di daerahmu.
      </p>
    </main>
  );
}
