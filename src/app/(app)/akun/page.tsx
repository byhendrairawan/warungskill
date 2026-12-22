"use client";
import { Kotak } from "@/components/dasar";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { PerluMasuk } from "@/components/ui";
import { keluarAkun, useLisensi } from "@/components/GerbangLisensi";
import { PerangkatSaya } from "./PerangkatSaya";
import { BATAS } from "@/lib/batas";
import { Tags, Store, Heart, LogOut, UserCircle2, BellRing, Gift, ShieldCheck } from "lucide-react";

export default function Akun() {
  const { user, profil, simpanProfil } = useAuth();
  const router = useRouter();
  const { admin } = useLisensi();
  const [f, setF] = useState({ nama: "", nama_usaha: "", whatsapp: "", kota: "" });
  const [ok, setOk] = useState(false);
  const [gagal, setGagal] = useState("");
  useEffect(() => {
    if (profil) setF({ nama: profil.nama ?? "", nama_usaha: profil.nama_usaha ?? "", whatsapp: profil.whatsapp ?? "", kota: profil.kota ?? "" });
  }, [profil]);
  if (!user) return <main><Header judul="Akun" kembali="/" /><PerluMasuk pesan="Masuk untuk mengatur profil usaha" ikon={UserCircle2} manfaat={["Nama usaha & nomor WA tampil di desain promosi", "Harga bahan kotamu tersimpan di akun", "Semua data hanya bisa dilihat olehmu"]} /></main>;

  return (
    <main>
      <Header judul="Akun & Usaha" kembali="/" />
      <form
        className="kartu space-y-3 p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setGagal("");
          const g = await simpanProfil({ ...f, whatsapp: f.whatsapp.replace(/[^\d+]/g, "") });
          if (g) setGagal(g);
          else setOk(true);
        }}
      >
        <p className="text-sm text-teks-2 [overflow-wrap:anywhere]">{user.email}</p>
        {([["nama", "Nama panggilan"], ["nama_usaha", "Nama usaha"], ["whatsapp", "Nomor WhatsApp"], ["kota", "Kota"]] as const).map(([k, l]) => (
          <div key={k}>
            <label htmlFor={`akun-${k}`} className="label">{l}</label>
            <input id={`akun-${k}`} className="input" maxLength={BATAS.profil[k]} value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setOk(false); }} inputMode={k === "whatsapp" ? "tel" : undefined} placeholder={k === "whatsapp" ? "08123456789" : undefined} autoComplete={k === "whatsapp" ? "tel" : k === "nama" ? "nickname" : k === "kota" ? "address-level2" : "organization"} />
          </div>
        ))}
        {gagal && <div className="mt-2"><Kotak nada="bahaya">{gagal}</Kotak></div>}
        <button className="tombol w-full">{ok ? "Tersimpan" : "Simpan"}</button>
      </form>
      <div className="kartu mt-4 divide-y divide-garis">
        <Link href="/harga-bahan" className="flex items-center gap-3 p-4"><Tags size={20} />Harga bahan di kotaku</Link>
        <Link href="/favorit" className="flex items-center gap-3 p-4"><Heart size={20} />Resep favorit</Link>
        <Link href="/toko-saya" className="flex items-center gap-3 p-4"><Store size={20} />Toko online</Link>
        <Link href="/akun/ajak-teman" className="flex items-center gap-3 p-4"><Gift size={20} />Ajak teman, dapat komisi</Link>
        <Link href="/akun/pengingat" className="flex items-center gap-3 p-4"><BellRing size={20} />Pengingat & pasang app</Link>
        {admin && <Link href="/admin" className="flex items-center gap-3 p-4 font-bold text-brand-700"><ShieldCheck size={20} />Admin pembeli</Link>}
        <button onClick={async () => { await keluarAkun(); router.push("/masuk"); }} className="flex w-full items-center gap-3 p-4 text-bahaya"><LogOut size={20} />Keluar</button>
      </div>
      <PerangkatSaya />
    </main>
  );
}
