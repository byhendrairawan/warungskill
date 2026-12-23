"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Kolom, Kotak, Tombol } from "@/components/dasar";
import { useToast } from "@/components/Umpan";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { GagalMuat, Memuat, PerluMasuk } from "@/components/ui";
import { ambil, db } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { angka } from "@/lib/hitung";
import { laporGalat } from "@/lib/lapor";
import { teksDiAtas } from "@/lib/warna";
import { BATAS } from "@/lib/batas";
import { Copy, ExternalLink, MapPin, Share2, Store } from "lucide-react";
import { QrisPenjual } from "@/components/QrisPenjual";

type Toko = { slug: string; nama: string; tagline: string; whatsapp: string; area: string; cara_pesan: string; warna: string; aktif: boolean; qris?: string | null };
const WARNA = ["#C94A0A", "#1F7A4D", "#E5484D", "#8B5CF6", "#0EA5E9", "#DB2777", "#854D0E"];
const NAMA_WARNA: Record<string, string> = { "#C94A0A": "Oranye", "#1F7A4D": "Hijau", "#E5484D": "Merah", "#8B5CF6": "Ungu", "#0EA5E9": "Biru", "#DB2777": "Merah muda", "#854D0E": "Cokelat" };

const keSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export default function TokoSaya() {
  const { user, profil, siap } = useAuth();
  const [t, setT] = useState<Toko | null>(null);
  const [ada, setAda] = useState(false);
  const toast = useToast();
  const [pesan, setPesan] = useState(""); // galat isian / simpan
  const [proses, setProses] = useState(false);
  const termuat = useRef<string | null>(null); // akun yang datanya sudah masuk formulir: jangan timpa isian yang sedang diketik
  const [jumlahMenu, setJumlahMenu] = useState(0);
  const [galatMuat, setGalatMuat] = useState("");
  const [ulang, setUlang] = useState(0);

  useEffect(() => {
    if (!user || !siap || termuat.current === user.id) return;
    setGalatMuat("");
    ambil((sb) => sb.from("menu").select("id", { count: "exact", head: true }).eq("tampil_toko", true).then((r) => ({ data: r.count, error: r.error })))
      .then((n) => setJumlahMenu(n ?? 0))
      .catch((e) => laporGalat(e, "toko-saya:hitung-menu"));
    ambil((sb) => sb.from("toko").select("*").maybeSingle())
      .then((data) => {
        termuat.current = user.id;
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
  }, [user, siap, profil, ulang]);

  if (siap && !user) return <main><Header judul="Toko Online" /><PerluMasuk pesan="Buka toko online gratis, pesanan langsung ke WhatsApp" ikon={Store} manfaat={["Link toko sendiri untuk dibagikan ke pelanggan", "Pembeli pilih menu, pesanan masuk ke WA-mu", "Tanpa biaya bulanan dan tanpa potongan"]} /></main>;
  if (galatMuat) return <main><Header judul="Toko Online" /><GagalMuat pesan={galatMuat} onUlang={() => setUlang((n) => n + 1)} /></main>;
  if (!t) return <main><Header judul="Toko Online" /><Memuat /></main>;

  const url = typeof window !== "undefined" ? `${window.location.origin}/toko/${t.slug}` : "";

  const salinLink = () =>
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(url)) // clipboard tidak ada di sebagian browser dalam app (Instagram, Facebook)
      .then(() => toast("Link toko disalin"))
      .catch(() => toast("Link tidak bisa disalin otomatis. Tekan lama tulisan linknya untuk menyalin.", { jenis: "galat" }));

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proses) return;
    setPesan("");
    const wa = t.whatsapp.replace(/[^0-9]/g, "").replace(/^0/, "62");
    if (!/^[0-9]{9,15}$/.test(wa)) return setPesan("Nomor WhatsApp tidak valid. Contoh: 081234567890");
    const slug = keSlug(t.slug);
    if (slug.length < 3) return setPesan("Alamat link minimal 3 huruf/angka.");
    const row = { slug, nama: t.nama.trim().slice(0, BATAS.toko.nama), tagline: (t.tagline ?? "").slice(0, BATAS.toko.tagline), whatsapp: wa, area: (t.area ?? "").slice(0, BATAS.toko.area), cara_pesan: (t.cara_pesan ?? "").slice(0, BATAS.toko.cara_pesan), warna: t.warna, aktif: t.aktif };
    setProses(true);
    const { error } = await db()
      .then((sb) => (ada ? sb.from("toko").update(row).eq("user_id", user!.id) : sb.from("toko").insert(row)))
      .catch((e: unknown) => ({ error: e as { code?: string } }));
    setProses(false);
    if (error) return setPesan(error.code === "23505" ? "Alamat toko sudah dipakai orang lain, coba nama lain." : pesanGalat(error));
    setAda(true);
    setT({ ...t, ...row });
    toast(ada ? "Perubahan toko tersimpan" : "Toko sudah dibuka. Bagikan linknya ke pelanggan.");
  };

  return (
    <main>
      <Header judul="Toko Online" />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-6">
      <div className="lg:sticky lg:top-6 lg:order-2">
      <PratinjauToko t={t} jumlahMenu={jumlahMenu} />
      {ada && (
        <section className="mb-4 kartu p-4">
          <p className="text-sm text-teks-2">Link tokomu</p>
          <p className="break-all font-bold">{url}</p>
          <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
            <button className="flex items-center justify-center gap-1 min-h-11 rounded-full bg-white py-2 font-semibold text-tinta ring-1 ring-garis active:bg-kertas" onClick={salinLink}><Copy size={16} />Salin</button>
            <a className="flex items-center justify-center gap-1 min-h-11 rounded-full bg-white py-2 font-semibold text-tinta ring-1 ring-garis active:bg-kertas" href={`https://wa.me/?text=${encodeURIComponent(`Yuk pesan di ${t.nama}! Lihat menu & order langsung lewat link ini: ${url}`)}`} target="_blank" rel="noreferrer"><Share2 size={16} />Sebar</a>
            <a className="flex items-center justify-center gap-1 min-h-11 rounded-full bg-white py-2 font-semibold text-tinta ring-1 ring-garis active:bg-kertas" href={`/toko/${t.slug}`} target="_blank"><ExternalLink size={16} />Lihat</a>
          </div>
          <p className="mt-2 text-caption text-teks-2">Taruh link ini di bio Instagram, TikTok, dan status WhatsApp.</p>
        </section>
      )}
      </div>

      <div className="min-w-0">
      <form onSubmit={simpan} className="kartu space-y-3 p-4">
        <Kolom label="Nama toko"><input className="input" maxLength={BATAS.toko.nama} value={t.nama} required onChange={(e) => setT({ ...t, nama: e.target.value, slug: ada ? t.slug : keSlug(e.target.value) })} /></Kolom>
        <div>
          <label className="label">Alamat link</label>
          <div className="flex items-center rounded-2xl border border-black/10 bg-white pl-3 text-sm text-teks-3">
            /toko/<input aria-label="Alamat link toko" className="min-h-11 w-full min-w-0 rounded-r-2xl px-1 py-2.5 text-base text-tinta outline-none" value={t.slug} required minLength={3} onChange={(e) => setT({ ...t, slug: keSlug(e.target.value) })} />
          </div>
        </div>
        <Kolom label="Tagline"><input className="input" maxLength={BATAS.toko.tagline} value={t.tagline ?? ""} placeholder="mis. Risol & cireng, buka tiap sore" onChange={(e) => setT({ ...t, tagline: e.target.value })} /></Kolom>
        <Kolom label="Nomor WhatsApp penerima pesanan"><input className="input" inputMode="tel" required value={t.whatsapp} placeholder="08xxxxxxxxxx" onChange={(e) => setT({ ...t, whatsapp: e.target.value })} /></Kolom>
        <Kolom label="Area antar / kota"><input className="input" maxLength={BATAS.toko.area} value={t.area ?? ""} placeholder="mis. Bekasi Timur & sekitarnya" onChange={(e) => setT({ ...t, area: e.target.value })} /></Kolom>
        <Kolom label="Cara pesan & bayar"><textarea className="input" rows={2} maxLength={BATAS.toko.cara_pesan} value={t.cara_pesan ?? ""} onChange={(e) => setT({ ...t, cara_pesan: e.target.value })} /></Kolom>
        <div>
          <label className="label">Warna toko</label>
          <div className="flex flex-wrap gap-2.5">{WARNA.map((w) => <button type="button" key={w} aria-label={`Warna ${NAMA_WARNA[w] ?? w}`} aria-pressed={t.warna === w} onClick={() => setT({ ...t, warna: w })} className={`size-11 shrink-0 rounded-full ring-offset-2 ring-offset-white transition active:scale-90 ${t.warna === w ? "ring-[3px] ring-tinta" : ""}`} style={{ background: w }} />)}</div>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={t.aktif} onChange={(e) => setT({ ...t, aktif: e.target.checked })} />Toko buka (bisa dilihat pembeli)</label>
        {pesan && <Kotak nada="bahaya">{pesan}</Kotak>}
        <Tombol type="submit" penuh memuat={proses}>{proses ? "Menyimpan..." : ada ? "Simpan perubahan" : "Buat toko"}</Tombol>
      </form>
      {ada && <QrisPenjual userId={user!.id} awal={t.qris ?? null} />}
      <p className="mt-3 text-center text-sm text-teks-2">
        {angka(jumlahMenu)} menu tampil di toko. <Link href="/jualan/menu" className="inline-flex min-h-11 items-center font-bold text-brand-700">Atur menu & foto</Link>
      </p>
      </div>
      </div>
    </main>
  );
}

/** Kepala toko persis seperti yang dilihat pembeli, ikut berubah saat formulir diisi */
function PratinjauToko({ t, jumlahMenu }: { t: Toko; jumlahMenu: number }) {
  return (
    <figure className="mb-4">
      <figcaption className="mb-1.5 text-sm font-semibold text-teks-2">Yang dilihat pembeli{t.aktif ? "" : " (toko sedang tutup)"}</figcaption>
      <div className={`overflow-hidden rounded-3xl shadow-lembut ${t.aktif ? "" : "opacity-60"}`}>
        <div className="px-4 pt-5 pb-8 transition-colors duration-300" style={{ background: t.warna, color: teksDiAtas(t.warna) }}>
          <p className="line-clamp-2 text-xl leading-tight font-extrabold [overflow-wrap:anywhere]">{t.nama || "Nama toko"}</p>
          {t.tagline && <p className="mt-1 text-sm [overflow-wrap:anywhere]">{t.tagline}</p>}
          {t.area && <p className="mt-2 flex items-start gap-1.5 text-caption font-semibold"><MapPin size={14} aria-hidden className="mt-0.5 shrink-0" /><span className="min-w-0">{t.area}</span></p>}
        </div>
        <div className="relative -mt-4 rounded-t-3xl bg-krem px-4 py-3 text-caption text-teks-2">
          {t.cara_pesan && <p><b className="text-tinta">Cara pesan:</b> {t.cara_pesan}</p>}
          <p className={t.cara_pesan ? "mt-1" : ""}>{jumlahMenu ? `${angka(jumlahMenu)} menu bisa dipesan` : "Belum ada menu yang ditampilkan"}</p>
        </div>
      </div>
    </figure>
  );
}
