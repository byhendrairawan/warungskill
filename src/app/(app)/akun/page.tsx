"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { PerluMasuk } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { Tags, Store, Heart, LogOut, UserCircle2 } from "lucide-react";

export default function Akun() {
  const { user, profil, simpanProfil } = useAuth();
  const router = useRouter();
  const [f, setF] = useState({ nama: "", nama_usaha: "", whatsapp: "", kota: "" });
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (profil) setF({ nama: profil.nama ?? "", nama_usaha: profil.nama_usaha ?? "", whatsapp: profil.whatsapp ?? "", kota: profil.kota ?? "" });
  }, [profil]);
  if (!user) return <main><Header judul="Akun" kembali="/" /><PerluMasuk pesan="Daftar gratis untuk mengatur profil usaha" ikon={UserCircle2} manfaat={["Nama usaha & nomor WA tampil di desain promosi", "Harga bahan kotamu tersimpan di akun", "Semua data hanya bisa dilihat olehmu"]} /></main>;

  return (
    <main>
      <Header judul="Akun & Usaha" kembali="/" />
      <form
        className="kartu space-y-3 p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          await simpanProfil(f);
          setOk(true);
        }}
      >
        <p className="text-sm text-tinta/70">{user.email}</p>
        {([["nama", "Nama panggilan"], ["nama_usaha", "Nama usaha"], ["whatsapp", "Nomor WhatsApp"], ["kota", "Kota"]] as const).map(([k, l]) => (
          <div key={k}>
            <label className="label">{l}</label>
            <input className="input" value={f[k]} onChange={(e) => { setF({ ...f, [k]: e.target.value }); setOk(false); }} inputMode={k === "whatsapp" ? "tel" : undefined} />
          </div>
        ))}
        <button className="tombol w-full">{ok ? "Tersimpan ✓" : "Simpan"}</button>
      </form>
      <div className="kartu mt-4 divide-y divide-black/5">
        <Link href="/harga-bahan" className="flex items-center gap-3 p-4"><Tags size={20} />Harga bahan di kotaku</Link>
        <Link href="/favorit" className="flex items-center gap-3 p-4"><Heart size={20} />Resep favorit</Link>
        <Link href="/toko-saya" className="flex items-center gap-3 p-4"><Store size={20} />Toko online</Link>
        <button onClick={async () => { await supabase().auth.signOut(); router.push("/"); }} className="flex w-full items-center gap-3 p-4 text-cabai-500"><LogOut size={20} />Keluar</button>
      </div>
    </main>
  );
}
