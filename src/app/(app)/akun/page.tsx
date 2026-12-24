"use client";
import { Kotak, Tombol } from "@/components/dasar";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { PerluMasuk } from "@/components/ui";
import { keluarAkun, useLisensi } from "@/components/GerbangLisensi";
import { PerangkatSaya } from "./PerangkatSaya";
import { BATAS } from "@/lib/batas";
import { hurufDepan } from "@/lib/nama";
import { CadanganData } from "./CadanganData";
import { Heart, LogOut, UserCircle2, BellRing, Gift, ShieldCheck, ChevronRight, type LucideIcon } from "lucide-react";
import { IkonLabelHarga, IkonTokoPonsel } from "@/components/ikon";

const BARIS = "flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left font-semibold active:bg-kertas";
function Baris({ href, ikon: Ikon, children }: { href: string; ikon: LucideIcon; children: React.ReactNode }) {
  return <Link href={href} className={BARIS}><Ikon size={20} className="shrink-0 text-brand-700" aria-hidden /><span className="min-w-0 flex-1">{children}</span><ChevronRight size={18} className="shrink-0 text-teks-3" aria-hidden /></Link>;
}

export default function Akun() {
  const { user, profil, simpanProfil } = useAuth();
  const { admin } = useLisensi();
  const [f, setF] = useState({ nama: "", nama_usaha: "", whatsapp: "", kota: "" });
  const [ok, setOk] = useState(false);
  const [gagal, setGagal] = useState("");
  const [proses, setProses] = useState(false);
  const diketik = useRef(false); // isian yang belum tersimpan jangan diganti data dari server
  useEffect(() => {
    if (profil && !diketik.current) setF({ nama: profil.nama ?? "", nama_usaha: profil.nama_usaha ?? "", whatsapp: profil.whatsapp ?? "", kota: profil.kota ?? "" });
  }, [profil]);
  if (!user) return <main><Header judul="Akun" kembali="/" /><PerluMasuk pesan="Masuk untuk mengatur profil usaha" ikon={UserCircle2} manfaat={["Nama usaha & nomor WA tampil di desain promosi", "Harga bahan kotamu tersimpan di akun", "Semua data hanya bisa dilihat olehmu"]} /></main>;

  return (
    <main>
      <Header judul="Akun & Usaha" kembali="/" />
      <section aria-label="Profil" className="mb-4 flex items-center gap-3.5">
        <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-600 text-2xl font-extrabold text-white">{hurufDepan(profil?.nama_usaha || profil?.nama || user.email || "W")}</span>
        <div className="min-w-0">
          <p className="line-clamp-2 text-lg leading-tight font-extrabold">{profil?.nama_usaha || profil?.nama || "Usahaku"}</p>
          <p className="mt-0.5 text-sm text-teks-2 [overflow-wrap:anywhere]">{user.email}</p>
        </div>
      </section>
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-6">
      <form
        className="kartu space-y-3 p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (proses) return;
          setGagal("");
          setProses(true);
          const g = await simpanProfil({ ...f, whatsapp: f.whatsapp.replace(/[^\d+]/g, "") });
          setProses(false);
          if (g) setGagal(g);
          else {
            diketik.current = false;
            setOk(true);
          }
        }}
      >
        <h2 className="text-base font-extrabold">Profil usaha</h2>
        {([["nama", "Nama panggilan"], ["nama_usaha", "Nama usaha"], ["whatsapp", "Nomor WhatsApp"], ["kota", "Kota"]] as const).map(([k, l]) => (
          <div key={k}>
            <label htmlFor={`akun-${k}`} className="label">{l}</label>
            <input id={`akun-${k}`} className="input" maxLength={BATAS.profil[k]} value={f[k]} onChange={(e) => { diketik.current = true; setF({ ...f, [k]: e.target.value }); setOk(false); }} inputMode={k === "whatsapp" ? "tel" : undefined} placeholder={k === "whatsapp" ? "08123456789" : undefined} autoComplete={k === "whatsapp" ? "tel" : k === "nama" ? "nickname" : k === "kota" ? "address-level2" : "organization"} />
          </div>
        ))}
        {gagal && <div className="mt-2"><Kotak nada="bahaya">{gagal}</Kotak></div>}
        <Tombol type="submit" penuh memuat={proses}>{proses ? "Menyimpan..." : ok ? "Tersimpan" : "Simpan"}</Tombol>
      </form>
      <div>
      <nav aria-label="Akun" className="kartu mt-4 divide-y divide-garis overflow-hidden lg:mt-0">
        <Baris href="/toko-saya" ikon={IkonTokoPonsel}>Toko online</Baris>
        <Baris href="/harga-bahan" ikon={IkonLabelHarga}>Harga bahan di kotaku</Baris>
        <Baris href="/favorit" ikon={Heart}>Resep favorit</Baris>
        <Baris href="/akun/pengingat" ikon={BellRing}>Pengingat & pasang app</Baris>
        <Baris href="/akun/ajak-teman" ikon={Gift}>Ajak teman, dapat komisi</Baris>
        {admin && <Baris href="/admin" ikon={ShieldCheck}>Admin pembeli</Baris>}
      </nav>
      <CadanganData uid={user.id} usaha={profil?.nama_usaha ?? ""} />
      <PerangkatSaya />
      <button onClick={async () => { await keluarAkun(); window.location.href = "/masuk?mode=masuk"; }} className="kartu mt-4 flex min-h-14 w-full items-center gap-3 px-4 font-semibold text-bahaya active:bg-bahaya-50"><LogOut size={20} aria-hidden />Keluar</button>
      </div>
      </div>
    </main>
  );
}
