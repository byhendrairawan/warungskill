"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db } from "@/lib/db";
import { Header } from "@/components/Nav";
import { Kotak } from "@/components/dasar";
import { tujuanAman } from "@/lib/aman";
import { Eye, EyeOff, ShoppingBag } from "lucide-react";
import { LINK_BELI, WA_ADMIN } from "@/lib/lisensi";
import { Logo } from "@/components/Logo";

export default function Masuk() {
  const router = useRouter();
  const [mode, setMode] = useState<"masuk" | "lupa">("masuk");
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [pesan, setPesan] = useState("");
  const [info, setInfo] = useState("");
  const [proses, setProses] = useState(false);
  const [lihat, setLihat] = useState(false);
  const [lanjut, setLanjut] = useState("/");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const tujuan = tujuanAman(q.get("lanjut"));
    setLanjut(tujuan);
    if (q.get("mode") === "lupa" || q.get("mode") === "aktifkan") setMode("lupa");
    db().then((sb) => sb.auth.getSession()).then(({ data }) => { if (data.session) router.replace(tujuan); }).catch(() => {});
  }, [router]);

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    setProses(true);
    setPesan("");
    setInfo("");
    if (mode === "lupa") {
      try {
        const r = await fetch("/api/akun/lupa", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: email.trim() }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) setPesan(j.error ?? "Gagal mengirim. Coba lagi.");
        else setInfo(j.pesan);
      } catch {
        setPesan("Koneksi internet bermasalah. Coba lagi.");
      }
      return setProses(false);
    }
    const { error } = await db()
      .then((sb) => sb.auth.signInWithPassword({ email: email.trim(), password: sandi }))
      .catch((g: unknown) => ({ error: g as Error }));
    if (error) {
      setProses(false);
      return setPesan(terjemah(error.message));
    }
    router.replace(lanjut);
    router.refresh();
  };

  const beli = LINK_BELI || (WA_ADMIN ? `https://wa.me/${WA_ADMIN}?text=${encodeURIComponent("Halo, saya mau beli akses WarungSkill.")}` : "");

  return (
    <main className="halaman-sempit">
      <Header judul={mode === "lupa" ? "Buat / atur ulang kata sandi" : "Masuk"} />
      <div className="mb-3 flex justify-center"><Logo size={44} /></div>
      <p className="mb-5 text-center text-sm text-teks-2">1.100+ resep siap jual, kalkulator HPP, kasir, dan laporan.</p>
      <div className="kartu p-5">
        {mode === "lupa" && (
          <p className="mb-3 text-sm text-teks-2">
            Sudah membeli tapi belum punya kata sandi, atau lupa kata sandi? Masukkan email yang kamu pakai saat membeli. Kami kirim link untuk membuat kata sandi.
          </p>
        )}
        <form onSubmit={kirim} className="space-y-3">
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" type="email" inputMode="email" className="input" placeholder="nama@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" autoCapitalize="none" />
          </div>
          {mode === "masuk" && (
            <div>
              <label htmlFor="sandi" className="label">Kata sandi</label>
              <div className="relative">
                <input
                  id="sandi"
                  type={lihat ? "text" : "password"}
                  className="input pr-12"
                  placeholder="Kata sandimu"
                  value={sandi}
                  onChange={(e) => setSandi(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setLihat(!lihat)}
                  aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-teks-3 hover:bg-black/5"
                >
                  {lihat ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          )}
          {pesan && <Kotak nada="bahaya">{pesan}</Kotak>}
          {info && <Kotak nada="sukses" role="status">{info}</Kotak>}
          <button className="tombol w-full" disabled={proses}>{proses ? "Sebentar..." : mode === "lupa" ? "Kirim link ke email" : "Masuk"}</button>
        </form>
        <button
          type="button"
          onClick={() => { setMode(mode === "masuk" ? "lupa" : "masuk"); setPesan(""); setInfo(""); }}
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center text-sm font-bold text-brand-700"
        >
          {mode === "masuk" ? "Lupa kata sandi / belum punya kata sandi?" : "Kembali ke halaman masuk"}
        </button>
        <Link href="/akses" className="inline-flex min-h-11 w-full items-center justify-center text-sm font-bold text-brand-700">Sudah bayar? Ambil akses</Link>
      </div>
      {beli && (
        <a href={beli} target="_blank" rel="noopener" className="tombol-2 mt-4 w-full"><ShoppingBag size={18} /> Belum punya akses? Beli WarungSkill</a>
      )}
      <p className="mt-4 text-center text-xs text-teks-3">Data usahamu hanya bisa dilihat oleh kamu sendiri.</p>
    </main>
  );
}

function terjemah(m: string) {
  if (/Invalid login/i.test(m)) return "Email atau kata sandi salah.";
  if (/already registered/i.test(m)) return "Email sudah terdaftar. Silakan masuk.";
  if (/Password should be|weak/i.test(m)) return "Kata sandi terlalu lemah. Pakai minimal 8 karakter, campur huruf & angka.";
  if (/fetch|network|load|chunk/i.test(m)) return "Koneksi internet bermasalah. Coba lagi.";
  if (/Email not confirmed/i.test(m)) return "Email belum dikonfirmasi. Cek kotak masuk emailmu.";
  if (/rate limit/i.test(m)) return "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.";
  return m;
}
