import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabasePublik } from "@/lib/supabase";
import { fungsiBelumAda } from "@/lib/antrean";
import { MapPin } from "lucide-react";
import { teksDiAtas } from "@/lib/warna";
import Link from "next/link";
import Keranjang from "./Keranjang";

export const revalidate = 30;

type MenuPublik = { id: string; nama: string; harga: number; deskripsi: string | null; emoji: string | null; foto_url: string | null };

// cache(): judul halaman dan isinya memakai satu kali ambil data yang sama
const ambil = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const sb = supabasePublik();
  const { data: t, error } = await sb.rpc("toko_publik", { p_slug: slug });
  if (!error) {
    const toko = Array.isArray(t) ? t[0] : null;
    if (!toko) return null;
    const [{ data: menu, error: galatMenu }, { data: qris }] = await Promise.all([
      sb.rpc("menu_toko", { p_slug: slug }),
      // Fungsi terpisah supaya toko tetap jalan walau migrasi QRIS belum dipasang
      sb.rpc("toko_qris", { p_slug: slug }),
    ]);
    if (galatMenu) throw new Error(`menu_toko: ${galatMenu.message}`);
    return { toko: { ...toko, qris: typeof qris === "string" ? qris : null }, menu: (menu ?? []) as MenuPublik[] };
  }
  // Gangguan sesaat harus tampil sebagai "coba lagi", bukan "toko tidak ditemukan"
  if (!fungsiBelumAda(error)) throw new Error(`toko_publik: ${error.message}`);
  // Cadangan sementara bila fungsi database belum terpasang: hanya kolom aman.
  const { data: toko, error: galatToko } = await sb.from("toko").select("user_id,slug,nama,tagline,whatsapp,area,cara_pesan,warna").eq("slug", slug).eq("aktif", true).maybeSingle();
  if (galatToko) throw new Error(`toko: ${galatToko.message}`);
  if (!toko) return null;
  const { data: menu, error: galatMenu } = await sb.from("menu").select("id,nama,harga,deskripsi,emoji,foto_url").eq("user_id", toko.user_id).eq("tampil_toko", true).order("urutan").order("nama").limit(200);
  if (galatMenu) throw new Error(`menu: ${galatMenu.message}`);
  const { user_id: _u, ...aman } = toko;
  void _u;
  return { toko: aman, menu: (menu ?? []) as MenuPublik[] };
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await ambil((await params).slug).catch(() => undefined);
  if (d === undefined) return { title: "Toko" }; // gangguan sesaat: halaman galat yang menjelaskan
  if (!d) return { title: "Toko tidak ditemukan" };
  return { title: d.toko.nama, description: d.toko.tagline || `Pesan menu ${d.toko.nama} langsung lewat WhatsApp.` };
}

export default async function Toko({ params }: { params: Promise<{ slug: string }> }) {
  const d = await ambil((await params).slug);
  if (!d) notFound();
  const { toko, menu } = d;
  const warna = /^#[0-9a-f]{6}$/i.test(toko.warna ?? "") ? toko.warna : "#C94A0A";
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-32">
      <header className="px-5 pb-8 pt-10" style={{ background: warna, color: teksDiAtas(warna) }}>
        <h1 className="text-3xl font-extrabold text-balance">{toko.nama}</h1>
        {toko.tagline && <p className="mt-1">{toko.tagline}</p>}
        {toko.area && <p className="mt-3 flex items-start gap-1.5 text-sm font-semibold"><MapPin size={16} aria-hidden className="mt-0.5 shrink-0" /><span className="min-w-0">{toko.area}</span></p>}
      </header>
      <main className="-mt-4 rounded-t-3xl bg-krem px-4 pt-5">
        {toko.cara_pesan && <p className="kartu mb-4 p-3 text-sm"><b>Cara pesan:</b> {toko.cara_pesan}</p>}
        <Keranjang menu={menu} wa={toko.whatsapp} nama={toko.nama} warna={warna} slug={toko.slug} qris={"qris" in toko ? (toko.qris as string | null) : null} />
        <p className="mt-10 text-center text-caption text-teks-3">Toko dibuat dengan <Link href="/" className="inline-flex min-h-11 items-center font-semibold underline">WarungSkill</Link></p>
      </main>
    </div>
  );
}
