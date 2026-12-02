import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabasePublik } from "@/lib/supabase";
import Link from "next/link";
import Keranjang from "./Keranjang";

export const revalidate = 30;

async function ambil(slug: string) {
  const sb = supabasePublik();
  const { data: toko } = await sb.from("toko").select("user_id,slug,nama,tagline,whatsapp,area,cara_pesan,warna").eq("slug", slug).eq("aktif", true).maybeSingle();
  if (!toko) return null;
  const { data: menu } = await sb.from("menu").select("id,nama,harga,deskripsi,emoji,foto_url").eq("user_id", toko.user_id).eq("tampil_toko", true).order("urutan").order("created_at");
  return { toko, menu: menu ?? [] };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await ambil((await params).slug);
  if (!d) return { title: "Toko tidak ditemukan" };
  return { title: d.toko.nama, description: d.toko.tagline || `Pesan menu ${d.toko.nama} langsung lewat WhatsApp.` };
}

export default async function Toko({ params }: { params: Promise<{ slug: string }> }) {
  const d = await ambil((await params).slug);
  if (!d) notFound();
  const { toko, menu } = d;
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-32">
      <header className="px-5 pb-8 pt-10 text-white" style={{ background: toko.warna }}>
        <h1 className="text-3xl font-extrabold">{toko.nama}</h1>
        {toko.tagline && <p className="mt-1 text-white/90">{toko.tagline}</p>}
        {toko.area && <p className="mt-3 inline-block rounded-full bg-white/20 px-3 py-1 text-sm">📍 {toko.area}</p>}
      </header>
      <main className="-mt-4 rounded-t-3xl bg-krem px-4 pt-5">
        {toko.cara_pesan && <p className="kartu mb-4 p-3 text-sm"><b>Cara pesan:</b> {toko.cara_pesan}</p>}
        <Keranjang menu={menu} wa={toko.whatsapp} nama={toko.nama} warna={toko.warna} />
        <p className="mt-10 text-center text-xs text-tinta/40">Toko dibuat dengan <Link href="/" className="font-semibold">WarungSkill</Link></p>
      </main>
    </div>
  );
}
