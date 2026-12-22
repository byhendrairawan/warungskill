"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { GagalMuat, Memuat, PerluMasuk } from "@/components/ui";
import { ambil, db } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { laporGalat } from "@/lib/lapor";
import { teksDiAtas } from "@/lib/warna";
import { BATAS } from "@/lib/batas";
import { Copy, ExternalLink, Share2, Store } from "lucide-react";
import { QrisPenjual } from "@/components/QrisPenjual";

type Toko = { slug: string; nama: string; tagline: string; whatsapp: string; area: string; cara_pesan: string; warna: string; aktif: boolean; qris?: string | null };
const WARNA = ["#C94A0A", "#1F7A4D", "#E5484D", "#8B5CF6", "#0EA5E9", "#DB2777", "#854D0E"];
const NAMA_WARNA: Record<string, string> = { "#C94A0A": "Oranye", "#1F7A4D": "Hijau", "#E5484D": "Merah", "#8B5CF6": "Ungu", "#0EA5E9": "Biru", "#DB2777": "Merah muda", "#854D0E": "Cokelat" };

const keSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export default function TokoSaya() {
  const { user, profil, siap } = useAuth();
  const [t, setT] = useState<Toko | null>(null);
  const [ada, setAda] = useState(false);
  const [pesan, setPesan] = useState("");
  const [jumlahMenu, setJumlahMenu] = useState(0);
  const [galatMuat, setGalatMuat] = useState("");
  const [ulang, setUlang] = useState(0);

  useEffect(() => {
    if (!user) return;
    setGalatMuat("");
    ambil((sb) => sb.from("menu").select("id", { count: "exact", head: true }).eq("tampil_toko", true).then((r) => ({ data: r.count, error: r.error })))
      .then((n) => setJumlahMenu(n ?? 0))
      .catch((e) => laporGalat(e, "toko-saya:hitung-menu"));
    ambil((sb) => sb.from("toko").select("*").maybeSingle())
      .then((data) => {
        if (data) {
          setAda(true);
          setT({ ...(data as Toko), warna: /^#[0-9a-f]{6}$/i.test((data as Toko).warna ?? "") ? (data as Toko).warna : WARNA[0] });
        } else {
          const nama = (profil?.nama_usaha || "").slice(0, BATAS.toko.nama);
          setT({ slug: keSlug(nama), nama, tagline: "", whatsapp: profil?.whatsapp || "", area: (profil?.kota || "").slice(0, BATAS.toko.area), cara_pesan: "Pesan H-1 (PO). Bayar transfer/QRIS atau COD area terdekat.", warna: WARNA[0], aktif: true });
        }
      })
      // Bila gagal, jangan tampilkan form "Buat toko" baru: menyimpannya akan bentrok dengan toko yang sudah ada
      .catch((e) => setGalatMuat(pesanGalat(e, "Gagal memuat data toko")));
  }, [user, profil, ulang]);

  if (siap && !user) return <main><Header judul="Toko Online" /><PerluMasuk pesan="Buka toko online gratis, pesanan langsung ke WhatsApp" ikon={Store} manfaat={["Link toko sendiri untuk dibagikan ke pelanggan", "Pembeli pilih menu, pesanan masuk ke WA-mu", "Tanpa biaya bulanan dan tanpa potongan"]} /></main>;
  if (galatMuat) return <main><Header judul="Toko Online" /><GagalMuat pesan={galatMuat} onUlang={() => setUlang((n) => n + 1)} /></main>;
  if (!t) return <main><Header judul="Toko Online" /><Memuat /></main>;

  const url = typeof window !== "undefined" ? `${window.location.origin}/toko/${t.slug}` : "";

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPesan("");
    const wa = t.whatsapp.replace(/[^0-9]/g, "").replace(/^0/, "62");
    if (!/^[0-9]{9,15}$/.test(wa)) return setPesan("Nomor WhatsApp tidak valid. Contoh: 081234567890");
    const slug = keSlug(t.slug);
    if (slug.length < 3) return setPesan("Alamat link minimal 3 huruf/angka.");
    const row = { slug, nama: t.nama.trim().slice(0, BATAS.toko.nama), tagline: (t.tagline ?? "").slice(0, BATAS.toko.tagline), whatsapp: wa, area: (t.area ?? "").slice(0, BATAS.toko.area), cara_pesan: (t.cara_pesan ?? "").slice(0, BATAS.toko.cara_pesan), warna: t.warna, aktif: t.aktif };
    const { error } = await db()
      .then((sb) => (ada ? sb.from("toko").update(row).eq("user_id", user!.id) : sb.from("toko").insert(row)))
      .catch((e: unknown) => ({ error: e as { code?: string } }));
    if (error) return setPesan(error.code === "23505" ? "Alamat toko sudah dipakai orang lain, coba nama lain." : pesanGalat(error));
    setAda(true);
    setT({ ...t, ...row });
    setPesan("Toko tersimpan");
  };

  return (
    <main>
      <Header judul="Toko Online" />
      {ada && (
        <section className="mb-4 rounded-2xl p-4" style={{ background: t.warna, color: teksDiAtas(t.warna) }}>
          <p className="text-sm">Link tokomu</p>
          <p className="break-all font-bold">{url}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
            <button className="flex items-center justify-center gap-1 min-h-11 rounded-full bg-white py-2 font-semibold text-tinta" onClick={() => navigator.clipboard.writeText(url).then(() => setPesan("Link disalin"))}><Copy size={16} />Salin</button>
            <a className="flex items-center justify-center gap-1 min-h-11 rounded-full bg-white py-2 font-semibold text-tinta" href={`https://wa.me/?text=${encodeURIComponent(`Yuk pesan di ${t.nama}! Lihat menu & order langsung lewat link ini: ${url}`)}`} target="_blank" rel="noreferrer"><Share2 size={16} />Sebar</a>
            <a className="flex items-center justify-center gap-1 min-h-11 rounded-full bg-white py-2 font-semibold text-tinta" href={`/toko/${t.slug}`} target="_blank"><ExternalLink size={16} />Lihat</a>
          </div>
          <p className="mt-2 text-caption">Taruh link ini di bio Instagram, TikTok, dan status WhatsApp.</p>
        </section>
      )}

      <form onSubmit={simpan} className="kartu space-y-3 p-4">
        <div><label className="label">Nama toko</label><input aria-label="Nama toko" className="input" maxLength={BATAS.toko.nama} value={t.nama} required onChange={(e) => setT({ ...t, nama: e.target.value, slug: ada ? t.slug : keSlug(e.target.value) })} /></div>
        <div>
          <label className="label">Alamat link</label>
          <div className="flex items-center rounded-2xl border border-black/10 bg-white pl-3 text-sm text-teks-3">
            /toko/<input aria-label="Alamat link toko" className="min-h-11 w-full min-w-0 rounded-r-2xl px-1 py-2.5 text-base text-tinta outline-none" value={t.slug} required minLength={3} onChange={(e) => setT({ ...t, slug: keSlug(e.target.value) })} />
          </div>
        </div>
        <div><label className="label">Tagline</label><input aria-label="Tagline" className="input" maxLength={BATAS.toko.tagline} value={t.tagline ?? ""} placeholder="mis. Risol & cireng, buka tiap sore" onChange={(e) => setT({ ...t, tagline: e.target.value })} /></div>
        <div><label className="label">Nomor WhatsApp penerima pesanan</label><input aria-label="Nomor WhatsApp penerima pesanan" className="input" inputMode="tel" required value={t.whatsapp} placeholder="08xxxxxxxxxx" onChange={(e) => setT({ ...t, whatsapp: e.target.value })} /></div>
        <div><label className="label">Area antar / kota</label><input aria-label="Area antar / kota" className="input" maxLength={BATAS.toko.area} value={t.area ?? ""} placeholder="mis. Bekasi Timur & sekitarnya" onChange={(e) => setT({ ...t, area: e.target.value })} /></div>
        <div><label className="label">Cara pesan & bayar</label><textarea aria-label="Cara pesan & bayar" className="input" rows={2} maxLength={BATAS.toko.cara_pesan} value={t.cara_pesan ?? ""} onChange={(e) => setT({ ...t, cara_pesan: e.target.value })} /></div>
        <div>
          <label className="label">Warna toko</label>
          <div className="flex flex-wrap gap-2.5">{WARNA.map((w) => <button type="button" key={w} aria-label={`Warna ${NAMA_WARNA[w] ?? w}`} aria-pressed={t.warna === w} onClick={() => setT({ ...t, warna: w })} className={`size-11 shrink-0 rounded-full ring-offset-2 ring-offset-white transition active:scale-90 ${t.warna === w ? "ring-[3px] ring-tinta" : ""}`} style={{ background: w }} />)}</div>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={t.aktif} onChange={(e) => setT({ ...t, aktif: e.target.checked })} />Toko buka (bisa dilihat pembeli)</label>
        <button className="tombol w-full">{ada ? "Simpan perubahan" : "Buat toko"}</button>
        {pesan && <p role="status" className="text-center text-sm font-semibold text-brand-600">{pesan}</p>}
      </form>
      {ada && <QrisPenjual userId={user!.id} awal={t.qris ?? null} />}
      <p className="mt-3 text-center text-sm text-teks-2">
        {jumlahMenu} menu tampil di toko. <Link href="/jualan/menu" className="inline-flex min-h-11 items-center font-bold text-brand-700">Atur menu & foto</Link>
      </p>
    </main>
  );
}
