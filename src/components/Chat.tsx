"use client";
import { useEffect, useRef, useState } from "react";
import { obrolanAI } from "@/lib/ai";
import { useAuth } from "@/components/AuthProvider";
import { PerluMasuk } from "@/components/ui";
import { Kotak } from "@/components/dasar";
import { Send } from "lucide-react";
import { IkonMentor } from "@/components/ikon";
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

  if (siap && !user) return <PerluMasuk pesan="Masuk dulu untuk bertanya" ikon={IkonMentor} manfaat={["Dijawab AI, khusus soal usaha kuliner rumahan", "Bisa 40 pertanyaan sehari"]} />;

  const kirim = async (isi: string) => {
    if (!isi.trim() || proses) return;
    setErr("");
    const baru: Pesan[] = [...pesan, { role: "user", content: isi.trim() }];
    setPesan([...baru, { role: "assistant", content: "" }]);
    setTeks("");
    setProses(true);
    try {
      // Server memakai 12 pesan terakhir, 2.000 huruf per pesan. Kirim sebanyak itu saja supaya obrolan panjang tidak ditolak.
      await obrolanAI({ mode, pesan: baru.slice(-12).map((p) => ({ ...p, content: p.content.slice(0, 2000) })), ...ekstra }, (t) => setPesan([...baru, { role: "assistant", content: t }]));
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
            {saran.map((s) => <button key={s} className="chip h-auto text-left text-caption whitespace-normal" onClick={() => kirim(s)}>{s}</button>)}
          </div>
        )}
        {pesan.map((p, i) => (
          <div key={i} className={`max-w-[88%] rounded-2xl p-3 text-sm ${p.role === "user" ? "ml-auto whitespace-pre-wrap rounded-tr-sm bg-brand-600 text-white" : "rounded-tl-sm bg-white ring-1 ring-garis"}`}>
            {p.content ? (p.role === "assistant" ? <Markdown teks={p.content} /> : p.content) : <span className="animate-pulse text-teks-3">Sedang mengetik...</span>}
          </div>
        ))}
        {err && <Kotak nada="bahaya">{err}</Kotak>}
        <div ref={bawah} />
      </div>
      <form
        onSubmit={(e) => { e.preventDefault(); kirim(teks); }}
        className="sticky bottom-[92px] mt-4 flex gap-2 bg-krem py-2 lg:bottom-4 after:absolute after:inset-x-0 after:top-full after:h-24 after:bg-krem lg:after:hidden"
      >
        <input aria-label="Tulis pertanyaan" className="input" placeholder="Tulis pertanyaan..." value={teks} maxLength={1500} onChange={(e) => setTeks(e.target.value)} />
        <button className="tombol px-4" disabled={proses || !teks.trim()} aria-label="Kirim"><Send size={18} /></button>
      </form>
    </div>
  );
}
