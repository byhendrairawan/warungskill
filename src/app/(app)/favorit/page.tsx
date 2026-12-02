"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { KartuResep, PerluMasuk, Memuat } from "@/components/ui";
import { RESEP_MAP } from "@/data/resep";
import { supabase } from "@/lib/supabase";

export default function Favorit() {
  const { user, harga, siap } = useAuth();
  const [slugs, setSlugs] = useState<string[] | null>(null);
  useEffect(() => {
    if (!user) return;
    supabase().from("favorit").select("resep_slug").order("created_at", { ascending: false }).then(({ data }) => setSlugs((data ?? []).map((d) => d.resep_slug)));
  }, [user]);
  if (siap && !user) return <main><Header judul="Favoritku" kembali="/akun" /><PerluMasuk pesan="Masuk untuk menyimpan resep favorit" /></main>;
  return (
    <main>
      <Header judul="Favoritku" kembali="/akun" />
      {slugs === null ? <Memuat /> : slugs.length === 0 ? <p className="kartu p-4 text-sm text-tinta/60">Belum ada favorit. Tekan ikon hati di halaman resep.</p> : (
        <div className="space-y-3">{slugs.map((s) => RESEP_MAP[s] && <KartuResep key={s} r={RESEP_MAP[s]} harga={harga} />)}</div>
      )}
    </main>
  );
}
