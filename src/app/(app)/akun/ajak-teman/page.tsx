"use client";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { GagalMuat, Memuat, PerluMasuk } from "@/components/ui";
import { tabelBelumAda } from "@/components/TabJualan";
import { db } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { rupiah } from "@/lib/hitung";
import { KOMISI_PER_TEMAN, linkAjak, ringkasReferral, teksAjak, type BarisReferral } from "@/lib/referral";
import { linkWa } from "@/lib/wa";
import { Gift, Copy, Check, MessageCircle, Share2, UserPlus, ShoppingBag, Banknote } from "lucide-react";

const fungsiBelumAda = (e: { code?: string; message?: string } | null) => !!e && (e.code === "PGRST202" || e.code === "42883" || /could not find the function|does not exist/i.test(e.message ?? "") || tabelBelumAda(e));

export default function AjakTeman() {
  const { user, siap, profil } = useAuth();
  const [kode, setKode] = useState<string | null>(null);
  const [daftar, setDaftar] = useState<BarisReferral[]>([]);
  const [belumAda, setBelumAda] = useState(false);
  const [galat, setGalat] = useState("");
  const [salin, setSalin] = useState(false);

  const muat = useCallback(async () => {
    setGalat("");
    try {
      const sb = await db();
      const { data, error } = await sb.rpc("kode_referral_saya");
      if (error) {
        if (fungsiBelumAda(error)) return setBelumAda(true);
        throw error;
      }
      setKode(data as string);
      const { data: r } = await sb.from("referral").select("status,komisi,created_at").order("created_at", { ascending: false }).limit(500);
      setDaftar((r as BarisReferral[]) ?? []);
    } catch (e) {
      setGalat(pesanGalat(e, "Gagal memuat kode ajak teman"));
    }
  }, []);
  useEffect(() => {
    if (user) muat();
  }, [user, muat]);

  if (siap && !user) return <main><Header judul="Ajak Teman" kembali="/akun" /><PerluMasuk pesan="Masuk untuk mendapat link ajak teman" ikon={Gift} manfaat={["Dapat komisi tiap teman yang membeli", "Pantau teman yang sudah daftar", "Bagikan link sekali ketuk ke WA"]} /></main>;
  if (belumAda) return <main><Header judul="Ajak Teman" kembali="/akun" /><div className="kartu p-5"><p className="font-semibold">Program ajak teman segera hadir</p><p className="mt-1 text-sm text-teks-2">Coba lagi beberapa saat lagi.</p></div></main>;
  if (galat) return <main><Header judul="Ajak Teman" kembali="/akun" /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!kode) return <main><Header judul="Ajak Teman" kembali="/akun" /><Memuat /></main>;

  const link = linkAjak(window.location.origin, kode);
  const teks = teksAjak(link, profil?.nama_usaha);
  const r = ringkasReferral(daftar);
  const bagikan = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "WarungSkill", text: teks });
        return;
      } catch {}
    }
    window.open(linkWa("", teks), "_blank");
  };

  return (
    <main>
      <Header judul="Ajak Teman" kembali="/akun" />
      <section className="relative overflow-hidden rounded-3xl bg-brand-900 p-5 text-white shadow-angkat">
        <span aria-hidden className="pointer-events-none absolute -top-16 -right-10 size-44 rounded-full bg-brand-600/40 blur-2xl" />
        <Gift size={28} className="relative text-kunyit-400" aria-hidden />
        <h2 className="relative mt-2 text-xl leading-snug">Ajak teman pakai WarungSkill, dapat {rupiah(KOMISI_PER_TEMAN)} per teman yang membeli</h2>
        <p className="relative mt-1 text-sm text-white/75">Bagikan link-mu. Teman yang daftar lewat link ini otomatis tercatat sebagai ajakanmu.</p>
        <div className="relative mt-4 flex items-center gap-2 rounded-2xl bg-white/10 p-2 pl-3">
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{link.replace(/^https?:\/\//, "")}</span>
          <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(link); setSalin(true); setTimeout(() => setSalin(false), 2000); } catch {} }} className="flex min-h-10 items-center gap-1 rounded-xl bg-white px-3 text-sm font-bold text-tinta">
            {salin ? <><Check size={16} />Tersalin</> : <><Copy size={16} />Salin</>}
          </button>
        </div>
        <div className="relative mt-3 grid grid-cols-2 gap-2">
          <a href={linkWa("", teks)} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-[#15803D] font-bold text-white"><MessageCircle size={18} />Kirim WA</a>
          <button type="button" onClick={bagikan} className="flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-white font-bold text-tinta"><Share2 size={18} />Bagikan</button>
        </div>
        <p className="relative mt-3 text-center text-caption text-white/60">Kode kamu: <b className="tracking-wider">{kode}</b></p>
      </section>

      <section className="mt-4 grid grid-cols-3 gap-2">
        <div className="kartu p-3"><UserPlus size={18} className="text-brand-700" aria-hidden /><p className="mt-1 text-lg font-extrabold">{r.daftar}</p><p className="text-caption text-teks-2">teman daftar</p></div>
        <div className="kartu p-3"><ShoppingBag size={18} className="text-brand-700" aria-hidden /><p className="mt-1 text-lg font-extrabold">{r.beli}</p><p className="text-caption text-teks-2">sudah membeli</p></div>
        <div className="kartu p-3"><Banknote size={18} className="text-sukses" aria-hidden /><p className="mt-1 text-lg font-extrabold text-sukses">{rupiah(r.komisi)}</p><p className="text-caption text-teks-2">komisi{r.dibayar ? `, ${rupiah(r.dibayar)} cair` : ""}</p></div>
      </section>

      <section className="kartu mt-4 p-4">
        <h2 className="font-extrabold">Cara kerjanya</h2>
        <ol className="mt-2 space-y-2 text-sm">
          <li className="flex gap-2"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-100 text-caption font-bold text-brand-700">1</span>Bagikan link ke teman, grup WA, atau status.</li>
          <li className="flex gap-2"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-100 text-caption font-bold text-brand-700">2</span>Teman membuka link lalu daftar akun baru di HP yang sama. Akun lama tidak bisa diklaim.</li>
          <li className="flex gap-2"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-100 text-caption font-bold text-brand-700">3</span>Saat teman membeli paket WarungSkill, komisi tercatat di sini dan dibayarkan oleh tim WarungSkill.</li>
        </ol>
      </section>

      {daftar.length > 0 && (
        <section className="kartu mt-4 p-4">
          <h2 className="font-extrabold">Riwayat ajakan</h2>
          <ul className="mt-2 divide-y divide-garis text-sm">
            {daftar.map((x, i) => (
              <li key={i} className="flex justify-between py-2">
                <span>Teman #{daftar.length - i} · {new Date(x.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span>
                <span className={`font-bold ${x.status === "daftar" ? "text-teks-3" : "text-sukses"}`}>{x.status === "daftar" ? "Daftar" : x.status === "beli" ? "Membeli" : "Komisi cair"}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
