"use client";
import Link from "next/link";
import { useAuth, useChecklist } from "@/components/AuthProvider";
import { RESEP } from "@/data/resep";
import { hitungResep } from "@/lib/hitung";
import { KartuResep } from "@/components/ui";
import { useState } from "react";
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

const TILE = [
  { href: "/resep", t: "Resep Siap Jual", d: `${RESEP.length} menu + hitungan modal`, icon: BookOpen, c: "#F97316" },
  { href: "/hpp", t: "Kalkulator HPP", d: "Hitung resepmu sendiri", icon: Calculator, c: "#1F7A4D" },
  { href: "/jualan", t: "Catat Jualan", d: "Untung harian otomatis", icon: Wallet, c: "#0EA5E9" },
  { href: "/toko-saya", t: "Toko Online", d: "Pesanan masuk ke WA", icon: Store, c: "#8B5CF6" },
  { href: "/alat/desain", t: "Desain Promosi", d: "Brosur, status WA, label", icon: Palette, c: "#EC4899" },
  { href: "/alat", t: "Asisten AI", d: "Nama usaha, caption, mentor", icon: Sparkles, c: "#F5B400" },
];

export default function Beranda() {
  const { user, profil, harga } = useAuth();
  const { data: cek, toggle } = useChecklist();
  const selesai = LANGKAH.filter((l) => cek[l.k]).length;
  const [semua, setSemua] = useState(false);
  // Tampilkan 3 langkah berikutnya yang belum selesai; sisanya bisa dibuka
  const tampil = semua ? LANGKAH : LANGKAH.filter((l) => !cek[l.k]).slice(0, 3);
  const modalKecil = [...RESEP]
    .sort((a, b) => hitungResep(a, harga).totalBelanja - hitungResep(b, harga).totalBelanja)
    .slice(0, 3);

  return (
    <main className="pt-4">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/icon.svg" alt="" className="size-9" />
          <div>
            <p className="text-xs text-tinta/70">Halo{profil?.nama ? `, ${profil.nama}` : ""} 👋</p>
            <p className="font-extrabold leading-tight">{profil?.nama_usaha || "WarungSkill"}</p>
          </div>
        </div>
        <Link href={user ? "/akun" : "/masuk"} className="flex min-h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold ring-1 ring-black/10 active:bg-black/5">
          <UserCircle2 size={18} /> {user ? "Akun" : "Masuk"}
        </Link>
      </div>

      <Link href="/resep" className="mb-4 flex min-h-12 items-center gap-2 rounded-xl border border-black/10 bg-white px-3 text-tinta/55 active:bg-black/5">
        <Search size={18} />
        <span className="text-base">Cari resep, mis. cireng, es teh…</span>
      </Link>

      {!user && (
        <section className="mb-4 overflow-hidden rounded-3xl bg-kunyit-100 p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-brand-700">Gratis untuk pemula</p>
          <h1 className="mt-1 text-2xl font-extrabold leading-tight">Mulai jualan makanan dari dapur rumah, tanpa tebak-tebakan.</h1>
          <p className="mt-2 text-sm text-tinta/70">Resep siap jual lengkap dengan modal & untung, kalkulator HPP, catat jualan, toko online ke WhatsApp, dan asisten AI.</p>
          <div className="mt-4 flex gap-2">
            <Link href="/masuk" className="tombol flex-1">Daftar gratis</Link>
            <Link href="/resep" className="tombol-2 flex-1">Lihat resep</Link>
          </div>
        </section>
      )}

      <section className="rounded-3xl bg-brand-600 p-5 text-white">
        <p className="text-sm text-white/80">Langkah mulai usaha</p>
        <p className="text-2xl font-extrabold">{selesai}/{LANGKAH.length} selesai</p>
        <div role="progressbar" aria-label="Kemajuan langkah mulai usaha" aria-valuemin={0} aria-valuemax={LANGKAH.length} aria-valuenow={selesai} className="mt-3 h-2 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-kunyit-400 transition-all" style={{ width: `${(selesai / LANGKAH.length) * 100}%` }} />
        </div>
        {selesai === LANGKAH.length && !semua ? (
          <p className="mt-4 rounded-xl bg-white/10 p-3 text-sm font-semibold">🎉 Semua langkah selesai. Selamat, usahamu sudah jalan!</p>
        ) : (
          <ol className="mt-3">
            {tampil.map((l) => {
              const i = LANGKAH.indexOf(l);
              return (
                <li key={l.k} className="flex items-center">
                  <button
                    onClick={() => toggle(l.k)}
                    aria-label={`${cek[l.k] ? "Tandai belum" : "Tandai selesai"}: ${l.t}`}
                    aria-pressed={!!cek[l.k]}
                    className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full active:bg-white/10"
                  >
                    <span className={`grid size-6 place-items-center rounded-full ring-2 ${cek[l.k] ? "bg-kunyit-400 ring-kunyit-400 text-brand-900" : "ring-white/60"}`}>
                      {cek[l.k] ? <Check size={14} strokeWidth={3} /> : <span className="text-[11px] font-bold">{i + 1}</span>}
                    </span>
                  </button>
                  <Link href={l.href} className={`flex min-h-11 flex-1 items-center justify-between text-sm ${cek[l.k] ? "text-white/65 line-through" : "font-medium"}`}>
                    {l.t}
                    <ChevronRight size={16} className="opacity-70" />
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
        <button
          onClick={() => setSemua(!semua)}
          aria-expanded={semua}
          className="mt-1 flex min-h-10 items-center gap-1 text-sm font-semibold text-kunyit-400"
        >
          {semua ? "Tampilkan langkah berikutnya saja" : `Lihat semua ${LANGKAH.length} langkah`}
          <ChevronDown size={16} className={`transition ${semua ? "rotate-180" : ""}`} />
        </button>
      </section>

      <section className="mt-5 grid grid-cols-2 gap-3">
        {TILE.map(({ href, t, d, icon: Icon, c }) => (
          <Link key={href} href={href} className="kartu kartu-tekan p-4">
            <div className="grid size-10 place-items-center rounded-xl" style={{ background: c + "1F", color: c }}>
              <Icon size={22} />
            </div>
            <p className="mt-2 font-bold leading-tight">{t}</p>
            <p className="text-xs text-tinta/70">{d}</p>
          </Link>
        ))}
      </section>

      <Link href="/harga-bahan" className="kartu kartu-tekan mt-3 flex items-center gap-3 p-4">
        <Tags className="text-kunyit-500" />
        <div className="flex-1">
          <p className="font-bold">Harga bahan di kotamu</p>
          <p className="text-xs text-tinta/70">Ubah harga sesuai pasar terdekat, semua hitungan resep ikut menyesuaikan.</p>
        </div>
        <ChevronRight size={18} className="text-tinta/55" />
      </Link>

      <section className="mt-6">
        <div className="mb-2 flex items-end justify-between">
          <div>
            <h2 className="text-lg font-extrabold">Modal paling kecil</h2>
            <p className="text-xs text-tinta/70">Cocok untuk coba jualan pertama</p>
          </div>
          <Link href="/resep" className="py-2 text-sm font-semibold text-brand-700">Lihat semua</Link>
        </div>
        <div className="space-y-3">
          {modalKecil.map((r) => <KartuResep key={r.slug} r={r} harga={harga} />)}
        </div>
      </section>

      <p className="mt-8 text-center text-xs text-tinta/65">
        Semua angka adalah perkiraan dari harga bahan rata-rata. Sesuaikan dengan harga di daerahmu.
      </p>
    </main>
  );
}
