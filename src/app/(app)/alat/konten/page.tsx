"use client";
import { Kotak } from "@/components/dasar";
import { useState } from "react";
import { Header } from "@/components/Nav";
import { PerluMasuk } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";
import { tanyaAI } from "@/lib/ai";
import { Copy, Sparkles, Check } from "lucide-react";

type Hasil = { caption: string[]; hook: { hook: string; alur: string }[]; hashtag: string[] };
const PLATFORM = ["Instagram", "TikTok", "Status WhatsApp", "Facebook"];
const TUJUAN = ["Buka pre-order", "Kenalkan menu baru", "Promo diskon", "Testimoni pembeli"];

function Salin({ teks }: { teks: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button aria-label="Salin" className="shrink-0 p-1.5 text-teks-3" onClick={() => { navigator.clipboard.writeText(teks); setOk(true); setTimeout(() => setOk(false), 1500); }}>
      {ok ? <Check size={16} className="text-brand-600" /> : <Copy size={16} />}
    </button>
  );
}

export default function Konten() {
  const { user, siap } = useAuth();
  const [f, setF] = useState({ menu: "", harga: "", platform: PLATFORM[0], tujuan: TUJUAN[0] });
  const [h, setH] = useState<Hasil | null>(null);
  const [proses, setProses] = useState(false);
  const [err, setErr] = useState("");
  if (siap && !user) return <main><Header judul="Caption & Ide Video" kembali="/alat" /><PerluMasuk pesan="Masuk untuk bikin caption & ide video" ikon={Sparkles} manfaat={["Caption IG & WA siap salin", "Ide hook video pendek yang bikin berhenti scroll", "Hashtag yang pas untuk jualan makanan"]} /></main>;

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
      <form onSubmit={buat} className="kartu space-y-3 p-4">
        <div><label className="label">Menu yang dipromosikan</label><input aria-label="Menu yang dipromosikan" className="input" required placeholder="mis. Risol mayo isi 10" value={f.menu} onChange={(e) => setF({ ...f, menu: e.target.value })} /></div>
        <div><label className="label">Harga (opsional)</label><input aria-label="Harga (opsional)" className="input" placeholder="mis. Rp35.000/box" value={f.harga} onChange={(e) => setF({ ...f, harga: e.target.value })} /></div>
        <div><label className="label">Platform</label><div className="flex flex-wrap gap-2">{PLATFORM.map((p) => <button type="button" key={p} className={`chip text-caption ${f.platform === p ? "chip-aktif" : ""}`} onClick={() => setF({ ...f, platform: p })}>{p}</button>)}</div></div>
        <div><label className="label">Tujuan</label><div className="flex flex-wrap gap-2">{TUJUAN.map((p) => <button type="button" key={p} className={`chip text-caption ${f.tujuan === p ? "chip-aktif" : ""}`} onClick={() => setF({ ...f, tujuan: p })}>{p}</button>)}</div></div>
        <button className="tombol w-full" disabled={proses}><Sparkles size={18} />{proses ? "Sedang menulis..." : "Buat konten"}</button>
        {err && <div className="mt-2"><Kotak nada="bahaya">{err}</Kotak></div>}
      </form>

      {h && (
        <div className="mt-4 space-y-4">
          <section>
            <h2 className="font-extrabold">Caption siap posting</h2>
            {h.caption.map((c, i) => (
              <div key={i} className="kartu mt-2 flex gap-2 whitespace-pre-wrap p-3 text-sm"><p className="flex-1">{c}</p><Salin teks={c} /></div>
            ))}
          </section>
          <section>
            <h2 className="font-extrabold">Ide video pendek</h2>
            {h.hook.map((x, i) => (
              <div key={i} className="kartu mt-2 p-3 text-sm">
                <div className="flex gap-2"><p className="flex-1 font-bold">{x.hook}</p><Salin teks={`${x.hook}\n${x.alur}`} /></div>
                <p className="mt-1 whitespace-pre-wrap text-teks-2">{x.alur}</p>
              </div>
            ))}
          </section>
          <section className="kartu p-3">
            <div className="flex items-center justify-between"><h2 className="font-extrabold">Hashtag</h2><Salin teks={h.hashtag.join(" ")} /></div>
            <p className="mt-1 text-sm text-brand-600">{h.hashtag.join(" ")}</p>
          </section>
        </div>
      )}
    </main>
  );
}
