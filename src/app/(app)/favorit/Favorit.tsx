"use client";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { KartuResep, PerluMasuk, Memuat } from "@/components/ui";
import type { ResepKartu } from "@/data/kategori";
import { supabase } from "@/lib/supabase";

export default function Favorit({ resep }: { resep: ResepKartu[] }) {
  const RESEP_MAP = Object.fromEntries(resep.map((r) => [r.slug, r]));
  const { user, harga, siap } = useAuth();
  const [slugs, setSlugs] = useState<string[] | null>(null);
  useEffect(() => {
    if (!user) return;
    supabase().from("favorit").select("resep_slug").order("created_at", { ascending: false }).then(({ data }) => setSlugs((data ?? []).map((d) => d.resep_slug)));
  }, [user]);
  if (siap && !user) return <main><Header judul="Favoritku" kembali="/akun" /><PerluMasuk pesan="Daftar gratis untuk menyimpan resep favorit" ikon={Heart} manfaat={["Kumpulkan menu andalan di satu tempat", "Buka lagi dengan cepat saat mau masak", "Tersimpan di akun, aman ganti HP"]} /></main>;
  return (
    <main>
      <Header judul="Favoritku" kembali="/akun" />
      {slugs === null ? <Memuat /> : slugs.length === 0 ? <p className="kartu p-4 text-sm text-tinta/70">Belum ada favorit. Tekan ikon hati di halaman resep.</p> : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-5">{slugs.map((s) => RESEP_MAP[s] && <KartuResep key={s} r={RESEP_MAP[s]} harga={harga} />)}</div>
      )}
    </main>
  );
}
