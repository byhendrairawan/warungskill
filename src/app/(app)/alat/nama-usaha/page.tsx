"use client";
import { Kotak, Tombol } from "@/components/dasar";
import { useEffect, useRef, useState } from "react";
import { Header } from "@/components/Nav";
import { PerluMasuk } from "@/components/ui";
import { TombolSalin } from "@/components/Salin";
import { useToast } from "@/components/Umpan";
import { useAuth } from "@/components/AuthProvider";
import { tanyaAI } from "@/lib/ai";
import { Check } from "lucide-react";
import { IkonPapanNama } from "@/components/ikon";

type Ide = { nama: string; tagline: string; alasan: string };
const KESAN = ["Lucu", "Rumahan", "Modern", "Tradisional", "Premium"];

export default function NamaUsaha() {
  const { user, siap, profil, simpanProfil } = useAuth();
  const [f, setF] = useState({ jualan: "", kesan: KESAN[0], kata: "", kota: "" });
  const [ide, setIde] = useState<Ide[]>([]);
  const hasil = useRef<HTMLDivElement>(null);
  // Di HP hasilnya ada di bawah formulir: bawa ke layar begitu jadi
  useEffect(() => {
    if (ide.length > 0 && window.innerWidth < 1024) hasil.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [ide]);
  const [proses, setProses] = useState(false);
  const [err, setErr] = useState("");
  const toast = useToast();
  const pakai = async (nama: string) => {
    const g = await simpanProfil({ nama_usaha: nama });
    toast(g ?? `Nama usahamu sekarang ${nama}`, { jenis: g ? "galat" : "sukses" });
  };

  if (siap && !user) return <main><Header judul="Cari Nama Usaha" kembali="/alat" /><PerluMasuk pesan="Masuk untuk mencari nama usaha" ikon={IkonPapanNama} manfaat={["6 ide nama dan tagline sekali cari", "Disesuaikan dengan menu dan kotamu", "Nama pilihanmu bisa langsung dipakai di profil usaha"]} /></main>;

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
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <form onSubmit={buat} className="kartu space-y-3 p-4">
        <div><label className="label" htmlFor="nu-jualan">Kamu mau jualan apa?</label><input id="nu-jualan" maxLength={120} className="input" required placeholder="mis. cireng isi & camilan pedas" value={f.jualan} onChange={(e) => setF({ ...f, jualan: e.target.value })} /></div>
        <div role="group" aria-labelledby="nu-kesan">
          <p id="nu-kesan" className="label">Kesan yang diinginkan</p>
          <div className="flex flex-wrap gap-2">{KESAN.map((k) => <button type="button" key={k} aria-pressed={f.kesan === k} className={`chip text-caption ${f.kesan === k ? "chip-aktif" : ""}`} onClick={() => setF({ ...f, kesan: k })}>{k}</button>)}</div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="nu-kata">Kata wajib (opsional)</label><input id="nu-kata" maxLength={60} className="input" placeholder="mis. Mak, Dapur" value={f.kata} onChange={(e) => setF({ ...f, kata: e.target.value })} /></div>
          <div><label className="label" htmlFor="nu-kota">Kota (opsional)</label><input id="nu-kota" maxLength={60} className="input" value={f.kota} onChange={(e) => setF({ ...f, kota: e.target.value })} /></div>
        </div>
        <Tombol type="submit" penuh memuat={proses}>{proses ? "Sedang mencari ide..." : "Cari nama"}</Tombol>
        {err && <div className="mt-2"><Kotak nada="bahaya">{err}</Kotak></div>}
      </form>

      <div ref={hasil} className="mt-4 scroll-mt-4 lg:mt-0" aria-live="polite">
      {!(ide.length > 0) && (
        <p className="hidden rounded-3xl border border-dashed border-garis p-8 text-center text-sm text-teks-2 lg:block">6 ide nama beserta tagline-nya akan tampil di sini.</p>
      )}
      <ul className="space-y-2">
        {ide.map((i) => (
          <li key={i.nama} className="kartu p-4">
            <div className="flex items-start gap-2">
              <div className="flex-1">
                <p className="text-lg font-extrabold">{i.nama}</p>
                <p className="text-sm font-semibold text-brand-700">“{i.tagline}”</p>
                <p className="mt-1 text-caption text-teks-2">{i.alasan}</p>
              </div>
              <TombolSalin teks={`${i.nama} - ${i.tagline}`} label={`Salin ${i.nama}`} className="-mr-2 -mt-2" />
            </div>
            <Tombol varian="kedua" ukuran="sm" className="mt-2" ikon={profil?.nama_usaha === i.nama.slice(0, 80) ? Check : undefined} disabled={profil?.nama_usaha === i.nama.slice(0, 80)} onClick={() => pakai(i.nama.slice(0, 80))}>{profil?.nama_usaha === i.nama.slice(0, 80) ? "Dipakai di profilmu" : "Pakai sebagai nama usahaku"}</Tombol>
          </li>
        ))}
      </ul>
      </div>
      </div>
    </main>
  );
}
