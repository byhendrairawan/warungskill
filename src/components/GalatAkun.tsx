"use client";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Kotak, Tombol } from "@/components/dasar";

/** Profil atau harga bahan gagal dimuat: tanpa pemberitahuan ini, hitungan diam-diam memakai harga bawaan. */
export function GalatAkun() {
  const { user, galatProfil, muatUlang } = useAuth();
  const [proses, setProses] = useState(false);
  if (!user || !galatProfil) return null;
  const coba = async () => {
    setProses(true);
    await muatUlang();
    setProses(false);
  };
  return (
    <div className="pt-3 print:hidden">
      <Kotak nada="peringatan" role="status" judul="Data akun belum termuat" aksi={<Tombol varian="kedua" ukuran="sm" memuat={proses} onClick={coba}>Coba lagi</Tombol>}>
        Harga bahan yang kamu isi sendiri mungkin belum terpakai di hitungan.
      </Kotak>
    </div>
  );
}
