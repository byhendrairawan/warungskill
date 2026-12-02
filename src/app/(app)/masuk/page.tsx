"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Header } from "@/components/Nav";

export default function Masuk() {
  const router = useRouter();
  const [mode, setMode] = useState<"masuk" | "daftar">("daftar");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [pesan, setPesan] = useState("");
  const [proses, setProses] = useState(false);

  useEffect(() => {
    supabase().auth.getSession().then(({ data }) => { if (data.session) router.replace("/"); });
  }, [router]);

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    setProses(true);
    setPesan("");
    const sb = supabase();
    if (mode === "daftar") {
      const { data, error } = await sb.auth.signUp({ email: email.trim(), password: sandi, options: { data: { nama: nama.trim().slice(0, 80) } } });
      if (error) {
        setProses(false);
        return setPesan(terjemah(error.message));
      }
      if (!data.session) {
        // Coba langsung masuk (bila konfirmasi email tidak diwajibkan)
        const { error: e2 } = await sb.auth.signInWithPassword({ email: email.trim(), password: sandi });
        if (e2) {
          setProses(false);
          return setPesan("Akun dibuat. Cek email kamu untuk konfirmasi, lalu masuk.");
        }
      }
    } else {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: sandi });
      if (error) {
        setProses(false);
        return setPesan(terjemah(error.message));
      }
    }
    router.replace("/");
    router.refresh();
  };

  return (
    <main>
      <Header judul={mode === "daftar" ? "Daftar Gratis" : "Masuk"} kembali="/" />
      <div className="kartu p-5">
        <div className="mb-4 grid grid-cols-2 rounded-xl bg-black/5 p-1">
          {(["daftar", "masuk"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-lg py-2 text-sm font-semibold ${mode === m ? "bg-white shadow" : "text-tinta/60"}`}>
              {m === "daftar" ? "Daftar" : "Masuk"}
            </button>
          ))}
        </div>
        <form onSubmit={kirim} className="space-y-3">
          {mode === "daftar" && (
            <div>
              <label className="label">Nama panggilan</label>
              <input className="input" value={nama} maxLength={80} onChange={(e) => setNama(e.target.value)} required autoComplete="nickname" />
            </div>
          )}
          <div>
            <label className="label">Email</label>
            <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          <div>
            <label className="label">Kata sandi</label>
            <input type="password" className="input" value={sandi} onChange={(e) => setSandi(e.target.value)} required minLength={8} autoComplete={mode === "daftar" ? "new-password" : "current-password"} />
          </div>
          <button className="tombol w-full" disabled={proses}>{proses ? "Sebentar..." : mode === "daftar" ? "Buat akun" : "Masuk"}</button>
        </form>
        {pesan && <p className="mt-3 text-center text-sm font-semibold text-cabai-500">{pesan}</p>}
      </div>
      <p className="mt-4 text-center text-xs text-tinta/50">Data usahamu hanya bisa dilihat oleh kamu sendiri.</p>
    </main>
  );
}

function terjemah(m: string) {
  if (/Invalid login/i.test(m)) return "Email atau kata sandi salah.";
  if (/already registered/i.test(m)) return "Email sudah terdaftar. Silakan masuk.";
  if (/Password should be|weak/i.test(m)) return "Kata sandi terlalu lemah. Pakai minimal 8 karakter, campur huruf & angka.";
  if (/fetch|network/i.test(m)) return "Koneksi internet bermasalah. Coba lagi.";
  if (/Email not confirmed/i.test(m)) return "Email belum dikonfirmasi. Cek kotak masuk emailmu.";
  if (/rate limit/i.test(m)) return "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.";
  return m;
}
