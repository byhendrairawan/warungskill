"use client";
import { useEffect, useRef, useState } from "react";
import { obrolanAI } from "@/lib/ai";
import { useAuth } from "@/components/AuthProvider";
import { PerluMasuk } from "@/components/ui";
import { Send, Sparkles } from "lucide-react";
import { Markdown } from "@/components/Markdown";

type Pesan = { role: "user" | "assistant"; content: string };

export function Chat({ mode, sapaan, saran, ekstra }: { mode: string; sapaan: string; saran: string[]; ekstra?: Record<string, unknown> }) {
  const { user, siap } = useAuth();
  const [pesan, setPesan] = useState<Pesan[]>([]);
  const [teks, setTeks] = useState("");
  const [proses, setProses] = useState(false);
  const [err, setErr] = useState("");
  const bawah = useRef<HTMLDivElement>(null);
  // Kurung kurawal wajib: Chrome baru mengembalikan Promise dari scrollIntoView, dan React akan
  // menganggap nilai kembalian effect sebagai fungsi pembersih (penyebab layar "Ups, ada yang error").
  useEffect(() => {
    bawah.current?.scrollIntoView({ behavior: "smooth" });
  }, [pesan]);

  if (siap && !user) return <PerluMasuk pesan="Daftar gratis untuk ngobrol dengan asisten AI" ikon={Sparkles} manfaat={["Jawaban khusus usaha kuliner rumahan", "Tanya kapan saja, dalam Bahasa Indonesia", "Riwayat obrolan tersimpan di akunmu"]} />;

  const kirim = async (isi: string) => {
    if (!isi.trim() || proses) return;
    setErr("");
    const baru: Pesan[] = [...pesan, { role: "user", content: isi.trim() }];
    setPesan([...baru, { role: "assistant", content: "" }]);
    setTeks("");
    setProses(true);
    try {
      await obrolanAI({ mode, pesan: baru, ...ekstra }, (t) => setPesan([...baru, { role: "assistant", content: t }]));
    } catch (e) {
      setErr((e as Error).message);
      setPesan(pesan);
      setTeks(isi);
    }
    setProses(false);
  };

  return (
    <div className="flex flex-col">
      <div className="space-y-3">
        <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white p-3 text-sm ring-1 ring-garis">{sapaan}</div>
        {pesan.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {saran.map((s) => <button key={s} className="chip text-left text-xs" onClick={() => kirim(s)}>{s}</button>)}
          </div>
        )}
        {pesan.map((p, i) => (
          <div key={i} className={`max-w-[88%] rounded-2xl p-3 text-sm ${p.role === "user" ? "ml-auto whitespace-pre-wrap rounded-tr-sm bg-brand-600 text-white" : "rounded-tl-sm bg-white ring-1 ring-garis"}`}>
            {p.content ? (p.role === "assistant" ? <Markdown teks={p.content} /> : p.content) : <span className="animate-pulse text-tinta/65">Sedang mengetik...</span>}
          </div>
        ))}
        {err && <p className="text-center text-sm text-cabai-500">{err}</p>}
        <div ref={bawah} />
      </div>
      <form
        onSubmit={(e) => { e.preventDefault(); kirim(teks); }}
        className="sticky bottom-[92px] mt-4 flex gap-2 rounded-2xl bg-krem py-2"
      >
        <input className="input" placeholder="Tulis pertanyaan..." value={teks} maxLength={1500} onChange={(e) => setTeks(e.target.value)} />
        <button className="tombol px-4" disabled={proses || !teks.trim()} aria-label="Kirim"><Send size={18} /></button>
      </form>
    </div>
  );
}
