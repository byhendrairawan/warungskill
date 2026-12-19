"use client";
import { Kotak } from "@/components/dasar";
import { useState } from "react";
import { Header } from "@/components/Nav";
import { PerluMasuk } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";
import { tanyaAI } from "@/lib/ai";
import { Copy, Sparkles, Check } from "lucide-react";

type Ide = { nama: string; tagline: string; alasan: string };
const KESAN = ["Lucu & playful", "Rumahan & hangat", "Modern & kekinian", "Tradisional", "Premium"];

export default function NamaUsaha() {
  const { user, siap, simpanProfil } = useAuth();
  const [f, setF] = useState({ jualan: "", kesan: KESAN[0], kata: "", kota: "" });
  const [ide, setIde] = useState<Ide[]>([]);
  const [proses, setProses] = useState(false);
  const [err, setErr] = useState("");
  const [disalin, setDisalin] = useState("");

  if (siap && !user) return <main><Header judul="Cari Nama Usaha" kembali="/alat" /><PerluMasuk pesan="Masuk untuk mencari nama usaha" ikon={Sparkles} manfaat={["Puluhan ide nama + tagline dalam hitungan detik", "Sesuai menu dan target pembelimu", "Simpan nama favorit ke profil usaha"]} /></main>;

  const buat = async (e: React.FormEvent) => {
    e.preventDefault();
    setProses(true);
    setErr("");
    try {
      const r = await tanyaAI<{ ide: Ide[] }>({ mode: "nama", ...f });
      setIde(r.ide);
    } catch (e) {
      setErr((e as Error).message);
    }
    setProses(false);
  };

  return (
    <main>
      <Header judul="Cari Nama Usaha" kembali="/alat" />
      <form onSubmit={buat} className="kartu space-y-3 p-4">
        <div><label className="label">Kamu mau jualan apa?</label><input aria-label="Kamu mau jualan apa?" className="input" required placeholder="mis. cireng isi & camilan pedas" value={f.jualan} onChange={(e) => setF({ ...f, jualan: e.target.value })} /></div>
        <div>
          <label className="label">Kesan yang diinginkan</label>
          <div className="flex flex-wrap gap-2">{KESAN.map((k) => <button type="button" key={k} className={`chip text-caption ${f.kesan === k ? "chip-aktif" : ""}`} onClick={() => setF({ ...f, kesan: k })}>{k}</button>)}</div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Kata wajib (opsional)</label><input aria-label="Kata wajib (opsional)" className="input" placeholder="mis. Mak, Dapur" value={f.kata} onChange={(e) => setF({ ...f, kata: e.target.value })} /></div>
          <div><label className="label">Kota (opsional)</label><input aria-label="Kota (opsional)" className="input" value={f.kota} onChange={(e) => setF({ ...f, kota: e.target.value })} /></div>
        </div>
        <button className="tombol w-full" disabled={proses}><Sparkles size={18} />{proses ? "Sedang mencari ide..." : "Cari nama"}</button>
        {err && <div className="mt-2"><Kotak nada="bahaya">{err}</Kotak></div>}
      </form>

      <ul className="mt-4 space-y-2">
        {ide.map((i) => (
          <li key={i.nama} className="kartu p-4">
            <div className="flex items-start gap-2">
              <div className="flex-1">
                <p className="text-lg font-extrabold">{i.nama}</p>
                <p className="text-sm font-semibold text-brand-600">“{i.tagline}”</p>
                <p className="mt-1 text-caption text-teks-2">{i.alasan}</p>
              </div>
              <button aria-label="Salin" className="p-2 text-teks-3" onClick={() => { navigator.clipboard.writeText(`${i.nama} - ${i.tagline}`); setDisalin(i.nama); }}>
                {disalin === i.nama ? <Check size={18} className="text-brand-600" /> : <Copy size={18} />}
              </button>
            </div>
            <button className="mt-2 text-caption font-semibold text-brand-600" onClick={() => simpanProfil({ nama_usaha: i.nama.slice(0, 80) }).then((g) => (g ? setErr(g) : setDisalin(i.nama)))}>Pakai sebagai nama usahaku</button>
          </li>
        ))}
      </ul>
    </main>
  );
}
