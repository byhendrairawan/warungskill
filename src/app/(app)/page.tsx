"use client";
import Link from "next/link";
import { useAuth, useChecklist } from "@/components/AuthProvider";
import { RESEP } from "@/data/resep";
import { hitungResep } from "@/lib/hitung";
import { KartuResep } from "@/components/ui";
import { BookOpen, Calculator, Store, Wallet, Sparkles, Palette, Tags, UserCircle2, Check, ChevronRight } from "lucide-react";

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
  const modalKecil = [...RESEP]
    .sort((a, b) => hitungResep(a, harga).totalBelanja - hitungResep(b, harga).totalBelanja)
    .slice(0, 3);

  return (
    <main className="pt-4">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/icon.svg" alt="" className="size-9" />
          <div>
            <p className="text-xs text-tinta/60">Halo{profil?.nama ? `, ${profil.nama}` : ""} 👋</p>
            <p className="font-extrabold leading-tight">{profil?.nama_usaha || "WarungSkill"}</p>
          </div>
        </div>
        <Link href={user ? "/akun" : "/masuk"} className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-semibold ring-1 ring-black/10">
          <UserCircle2 size={18} /> {user ? "Akun" : "Masuk"}
        </Link>
      </div>

      {!user && (
        <section className="mb-4 overflow-hidden rounded-3xl bg-kunyit-100 p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-kunyit-500">Gratis untuk pemula</p>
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
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-kunyit-400 transition-all" style={{ width: `${(selesai / LANGKAH.length) * 100}%` }} />
        </div>
        <ol className="mt-4 space-y-1.5">
          {LANGKAH.map((l, i) => (
            <li key={l.k} className="flex items-center gap-2">
              <button
                onClick={() => toggle(l.k)}
                aria-label={cek[l.k] ? "Tandai belum" : "Tandai selesai"}
                className={`grid size-6 shrink-0 place-items-center rounded-full ring-2 ${cek[l.k] ? "bg-kunyit-400 ring-kunyit-400 text-brand-900" : "ring-white/50"}`}
              >
                {cek[l.k] ? <Check size={14} strokeWidth={3} /> : <span className="text-[11px] font-bold">{i + 1}</span>}
              </button>
              <Link href={l.href} className={`flex flex-1 items-center justify-between text-sm ${cek[l.k] ? "text-white/60 line-through" : ""}`}>
                {l.t}
                <ChevronRight size={16} className="opacity-60" />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-5 grid grid-cols-2 gap-3">
        {TILE.map(({ href, t, d, icon: Icon, c }) => (
          <Link key={href} href={href} className="kartu p-4 transition hover:ring-brand-200">
            <div className="grid size-10 place-items-center rounded-xl" style={{ background: c + "1F", color: c }}>
              <Icon size={22} />
            </div>
            <p className="mt-2 font-bold leading-tight">{t}</p>
            <p className="text-xs text-tinta/60">{d}</p>
          </Link>
        ))}
      </section>

      <Link href="/harga-bahan" className="kartu mt-3 flex items-center gap-3 p-4">
        <Tags className="text-kunyit-500" />
        <div className="flex-1">
          <p className="font-bold">Harga bahan di kotamu</p>
          <p className="text-xs text-tinta/60">Ubah harga sesuai pasar terdekat, semua hitungan resep ikut menyesuaikan.</p>
        </div>
        <ChevronRight size={18} className="text-tinta/40" />
      </Link>

      <section className="mt-6">
        <div className="mb-2 flex items-end justify-between">
          <h2 className="text-lg font-extrabold">Modal paling kecil</h2>
          <Link href="/resep" className="text-sm font-semibold text-brand-600">Lihat semua</Link>
        </div>
        <div className="space-y-3">
          {modalKecil.map((r) => <KartuResep key={r.slug} r={r} harga={harga} />)}
        </div>
      </section>

      <p className="mt-8 text-center text-xs text-tinta/40">
        Semua angka adalah perkiraan dari harga bahan rata-rata. Sesuaikan dengan harga di daerahmu.
      </p>
    </main>
  );
}
