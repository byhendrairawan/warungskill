"use client";
import { Kotak, Tombol } from "@/components/dasar";
import { useEffect, useRef, useState } from "react";
import { Header } from "@/components/Nav";
import { PerluMasuk } from "@/components/ui";
import { TombolSalin } from "@/components/Salin";
import { useAuth } from "@/components/AuthProvider";
import { tanyaAI } from "@/lib/ai";
import { IkonToa } from "@/components/ikon";

type Hasil = { caption: string[]; hook: { hook: string; alur: string }[]; hashtag: string[] };
const PLATFORM = ["Instagram", "TikTok", "Status WhatsApp", "Facebook"];
const TUJUAN = ["Buka pre-order", "Kenalkan menu baru", "Promo diskon", "Testimoni pembeli"];

export default function Konten() {
  const { user, siap } = useAuth();
  const [f, setF] = useState({ menu: "", harga: "", platform: PLATFORM[0], tujuan: TUJUAN[0] });
  const [h, setH] = useState<Hasil | null>(null);
  const hasil = useRef<HTMLDivElement>(null);
  // Di HP hasilnya ada di bawah formulir: bawa ke layar begitu jadi
  useEffect(() => {
    if (h && window.innerWidth < 1024) hasil.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [h]);
  const [proses, setProses] = useState(false);
  const [err, setErr] = useState("");
  if (siap && !user) return <main><Header judul="Caption & Ide Video" kembali="/alat" /><PerluMasuk pesan="Masuk untuk bikin caption & ide video" ikon={IkonToa} manfaat={["3 caption siap salin", "3 ide video pendek beserta alurnya", "Hashtag untuk jualan makanan"]} /></main>;

  const buat = async (e: React.FormEvent) => {
    e.preventDefault();
    setProses(true);
    setErr("");
    try { setH(await tanyaAI<Hasil>({ mode: "konten", ...f })); } catch (e) { setErr((e as Error).message); }
    setProses(false);
  };

  return (
    <main>
      <Header judul="Caption & Ide Video" kembali="/alat" />
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <form onSubmit={buat} className="kartu space-y-3 p-4">
        <div><label className="label" htmlFor="kt-menu">Menu yang dipromosikan</label><input id="kt-menu" maxLength={120} className="input" required placeholder="mis. Risol mayo isi 10" value={f.menu} onChange={(e) => setF({ ...f, menu: e.target.value })} /></div>
        <div><label className="label" htmlFor="kt-harga">Harga (opsional)</label><input id="kt-harga" maxLength={60} className="input" placeholder="mis. Rp35.000/box" value={f.harga} onChange={(e) => setF({ ...f, harga: e.target.value })} /></div>
        <div role="group" aria-labelledby="kt-platform"><p id="kt-platform" className="label">Platform</p><div className="flex flex-wrap gap-2">{PLATFORM.map((p) => <button type="button" key={p} aria-pressed={f.platform === p} className={`chip text-caption ${f.platform === p ? "chip-aktif" : ""}`} onClick={() => setF({ ...f, platform: p })}>{p}</button>)}</div></div>
        <div role="group" aria-labelledby="kt-tujuan"><p id="kt-tujuan" className="label">Tujuan</p><div className="flex flex-wrap gap-2">{TUJUAN.map((p) => <button type="button" key={p} aria-pressed={f.tujuan === p} className={`chip text-caption ${f.tujuan === p ? "chip-aktif" : ""}`} onClick={() => setF({ ...f, tujuan: p })}>{p}</button>)}</div></div>
        <Tombol type="submit" penuh memuat={proses}>{proses ? "Sedang menulis..." : "Buat konten"}</Tombol>
        {err && <div className="mt-2"><Kotak nada="bahaya">{err}</Kotak></div>}
      </form>

      <div ref={hasil} className="mt-4 scroll-mt-4 lg:mt-0" aria-live="polite">
      {!h && (
        <p className="hidden rounded-3xl border border-dashed border-garis p-8 text-center text-sm text-teks-2 lg:block">Caption, ide video, dan hashtag akan tampil di sini.</p>
      )}
      {h && (
        <div className="space-y-4">
          <section>
            <h2 className="font-extrabold">Caption siap posting</h2>
            {h.caption.map((c, i) => (
              <div key={i} className="kartu mt-2 flex gap-2 whitespace-pre-wrap p-3 text-sm"><p className="flex-1">{c}</p><TombolSalin teks={c} label={`Salin caption ${i + 1}`} className="-mr-1.5 -mt-1.5" /></div>
            ))}
          </section>
          <section>
            <h2 className="font-extrabold">Ide video pendek</h2>
            {h.hook.map((x, i) => (
              <div key={i} className="kartu mt-2 p-3 text-sm">
                <div className="flex gap-2"><p className="flex-1 font-bold">{x.hook}</p><TombolSalin teks={`${x.hook}\n${x.alur}`} label={`Salin ide video ${i + 1}`} className="-mr-1.5 -mt-1.5" /></div>
                <p className="mt-1 whitespace-pre-wrap text-teks-2">{x.alur}</p>
              </div>
            ))}
          </section>
          <section className="kartu p-3">
            <div className="flex items-center justify-between"><h2 className="font-extrabold">Hashtag</h2><TombolSalin teks={h.hashtag.join(" ")} label="Salin hashtag" className="-mr-1.5" /></div>
            <p className="mt-1 text-sm text-brand-700">{h.hashtag.join(" ")}</p>
          </section>
        </div>
      )}
      </div>
      </div>
    </main>
  );
}
