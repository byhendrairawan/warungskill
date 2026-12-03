"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { Memuat, PerluMasuk } from "@/components/ui";
import { supabase } from "@/lib/supabase";
import { pesanGalat } from "@/lib/galat";
import { Copy, ExternalLink, Share2, Store } from "lucide-react";

type Toko = { slug: string; nama: string; tagline: string; whatsapp: string; area: string; cara_pesan: string; warna: string; aktif: boolean };
const WARNA = ["#1F7A4D", "#E5484D", "#F97316", "#8B5CF6", "#0EA5E9", "#DB2777", "#854D0E"];

const keSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export default function TokoSaya() {
  const { user, profil, siap } = useAuth();
  const [t, setT] = useState<Toko | null>(null);
  const [ada, setAda] = useState(false);
  const [pesan, setPesan] = useState("");
  const [jumlahMenu, setJumlahMenu] = useState(0);

  useEffect(() => {
    if (!user) return;
    const sb = supabase();
    sb.from("menu").select("id", { count: "exact", head: true }).eq("tampil_toko", true).then(({ count }) => setJumlahMenu(count ?? 0));
    sb.from("toko").select("*").maybeSingle().then(({ data }) => {
      if (data) {
        setAda(true);
        setT(data as Toko);
      } else {
        const nama = profil?.nama_usaha || "";
        setT({ slug: keSlug(nama), nama, tagline: "", whatsapp: profil?.whatsapp || "", area: profil?.kota || "", cara_pesan: "Pesan H-1 (PO). Bayar transfer/QRIS atau COD area terdekat.", warna: WARNA[0], aktif: true });
      }
    });
  }, [user, profil]);

  if (siap && !user) return <main><Header judul="Toko Online" /><PerluMasuk pesan="Buka toko online gratis, pesanan langsung ke WhatsApp" ikon={Store} manfaat={["Link toko sendiri untuk dibagikan ke pelanggan", "Pembeli pilih menu, pesanan masuk ke WA-mu", "Tanpa biaya bulanan dan tanpa potongan"]} /></main>;
  if (!t) return <main><Header judul="Toko Online" /><Memuat /></main>;

  const url = typeof window !== "undefined" ? `${window.location.origin}/toko/${t.slug}` : "";

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPesan("");
    const wa = t.whatsapp.replace(/[^0-9]/g, "").replace(/^0/, "62");
    if (!/^[0-9]{9,15}$/.test(wa)) return setPesan("Nomor WhatsApp tidak valid. Contoh: 081234567890");
    const slug = keSlug(t.slug);
    if (slug.length < 3) return setPesan("Alamat link minimal 3 huruf/angka.");
    const row = { slug, nama: t.nama.trim().slice(0, 100), tagline: (t.tagline ?? "").slice(0, 150), whatsapp: wa, area: (t.area ?? "").slice(0, 150), cara_pesan: (t.cara_pesan ?? "").slice(0, 400), warna: t.warna, aktif: t.aktif };
    const sb = supabase();
    const { error } = ada ? await sb.from("toko").update(row).eq("user_id", user!.id) : await sb.from("toko").insert(row);
    if (error) return setPesan(error.code === "23505" ? "Alamat toko sudah dipakai orang lain, coba nama lain." : pesanGalat(error));
    setAda(true);
    setT({ ...t, ...row });
    setPesan("Toko tersimpan");
  };

  return (
    <main>
      <Header judul="Toko Online" />
      {ada && (
        <section className="mb-4 rounded-2xl p-4 text-white" style={{ background: t.warna }}>
          <p className="text-sm text-white/80">Link tokomu</p>
          <p className="break-all font-bold">{url}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
            <button className="flex items-center justify-center gap-1 rounded-2xl bg-white/20 py-2" onClick={() => navigator.clipboard.writeText(url).then(() => setPesan("Link disalin ✓"))}><Copy size={16} />Salin</button>
            <a className="flex items-center justify-center gap-1 rounded-2xl bg-white/20 py-2" href={`https://wa.me/?text=${encodeURIComponent(`Yuk pesan di ${t.nama}! Lihat menu & order langsung lewat link ini: ${url}`)}`} target="_blank" rel="noreferrer"><Share2 size={16} />Sebar</a>
            <a className="flex items-center justify-center gap-1 rounded-2xl bg-white py-2 font-semibold" style={{ color: t.warna }} href={`/toko/${t.slug}`} target="_blank"><ExternalLink size={16} />Lihat</a>
          </div>
          <p className="mt-2 text-xs text-white/80">Taruh link ini di bio Instagram, TikTok, dan status WhatsApp.</p>
        </section>
      )}

      <form onSubmit={simpan} className="kartu space-y-3 p-4">
        <div><label className="label">Nama toko</label><input className="input" value={t.nama} required onChange={(e) => setT({ ...t, nama: e.target.value, slug: ada ? t.slug : keSlug(e.target.value) })} /></div>
        <div>
          <label className="label">Alamat link</label>
          <div className="flex items-center rounded-2xl border border-black/10 bg-white pl-3 text-sm text-tinta/65">
            /toko/<input className="w-full rounded-r-xl px-1 py-2.5 text-base text-tinta outline-none" value={t.slug} required minLength={3} onChange={(e) => setT({ ...t, slug: keSlug(e.target.value) })} />
          </div>
        </div>
        <div><label className="label">Tagline</label><input className="input" value={t.tagline ?? ""} placeholder="mis. Camilan renyah, bikin nagih" onChange={(e) => setT({ ...t, tagline: e.target.value })} /></div>
        <div><label className="label">Nomor WhatsApp penerima pesanan</label><input className="input" inputMode="tel" required value={t.whatsapp} placeholder="08xxxxxxxxxx" onChange={(e) => setT({ ...t, whatsapp: e.target.value })} /></div>
        <div><label className="label">Area antar / kota</label><input className="input" value={t.area ?? ""} placeholder="mis. Bekasi Timur & sekitarnya" onChange={(e) => setT({ ...t, area: e.target.value })} /></div>
        <div><label className="label">Cara pesan & bayar</label><textarea className="input" rows={2} value={t.cara_pesan ?? ""} onChange={(e) => setT({ ...t, cara_pesan: e.target.value })} /></div>
        <div>
          <label className="label">Warna toko</label>
          <div className="flex gap-2">{WARNA.map((w) => <button type="button" key={w} aria-label={w} onClick={() => setT({ ...t, warna: w })} className={`size-9 rounded-full ring-offset-2 ${t.warna === w ? "ring-2 ring-tinta" : ""}`} style={{ background: w }} />)}</div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-brand-600" checked={t.aktif} onChange={(e) => setT({ ...t, aktif: e.target.checked })} />Toko buka (bisa dilihat pembeli)</label>
        <button className="tombol w-full">{ada ? "Simpan perubahan" : "Buat toko"}</button>
        {pesan && <p className="text-center text-sm font-semibold text-brand-600">{pesan}</p>}
      </form>
      <p className="mt-3 text-center text-sm text-tinta/70">
        {jumlahMenu} menu tampil di toko. <Link href="/jualan/menu" className="font-semibold text-brand-600">Atur menu & foto</Link>
      </p>
    </main>
  );
}
