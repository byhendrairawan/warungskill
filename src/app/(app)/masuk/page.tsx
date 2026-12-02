"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Header } from "@/components/Nav";
import { Eye, EyeOff, BookOpen, Calculator, Store } from "lucide-react";

/** Hanya izinkan tujuan internal (cegah open redirect) */
function tujuanAman(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/masuk") ? v : "/";
}

export default function Masuk() {
  const router = useRouter();
  const [mode, setMode] = useState<"masuk" | "daftar">("daftar");
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [pesan, setPesan] = useState("");
  const [proses, setProses] = useState(false);
  const [lihat, setLihat] = useState(false);
  const [lanjut, setLanjut] = useState("/");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const tujuan = tujuanAman(q.get("lanjut"));
    setLanjut(tujuan);
    if (q.get("mode") === "masuk") setMode("masuk");
    supabase().auth.getSession().then(({ data }) => { if (data.session) router.replace(tujuan); });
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
    router.replace(lanjut);
    router.refresh();
  };

  return (
    <main>
      <Header judul={mode === "daftar" ? "Daftar Gratis" : "Masuk"} kembali="/" />
      {mode === "daftar" && (
        <div className="mb-4 flex justify-between gap-2 text-center text-xs font-semibold text-tinta/80">
          {[
            { i: BookOpen, t: "29 resep siap jual" },
            { i: Calculator, t: "Kalkulator HPP" },
            { i: Store, t: "Toko online ke WA" },
          ].map(({ i: I, t }) => (
            <div key={t} className="flex flex-1 flex-col items-center gap-1 rounded-2xl bg-white/70 p-2 ring-1 ring-black/5">
              <I size={20} className="text-brand-600" />
              {t}
            </div>
          ))}
        </div>
      )}
      <div className="kartu p-5">
        <div role="tablist" aria-label="Pilih daftar atau masuk" className="mb-4 grid grid-cols-2 rounded-xl bg-black/5 p-1">
          {(["daftar", "masuk"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => { setMode(m); setPesan(""); }}
              className={`min-h-10 rounded-lg text-sm font-semibold transition ${mode === m ? "bg-white shadow" : "text-tinta/70"}`}
            >
              {m === "daftar" ? "Daftar baru" : "Sudah punya akun"}
            </button>
          ))}
        </div>
        <form onSubmit={kirim} className="space-y-3">
          {mode === "daftar" && (
            <div>
              <label htmlFor="nama" className="label">Nama panggilan</label>
              <input id="nama" className="input" placeholder="mis. Bu Rina" value={nama} maxLength={80} onChange={(e) => setNama(e.target.value)} required autoComplete="nickname" />
            </div>
          )}
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" type="email" inputMode="email" className="input" placeholder="nama@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" autoCapitalize="none" />
          </div>
          <div>
            <label htmlFor="sandi" className="label">Kata sandi</label>
            <div className="relative">
              <input
                id="sandi"
                type={lihat ? "text" : "password"}
                className="input pr-12"
                placeholder={mode === "daftar" ? "Minimal 8 karakter" : "Kata sandimu"}
                value={sandi}
                onChange={(e) => setSandi(e.target.value)}
                required
                minLength={8}
                aria-describedby={mode === "daftar" ? "sandi-info" : undefined}
                autoComplete={mode === "daftar" ? "new-password" : "current-password"}
              />
              <button
                type="button"
                onClick={() => setLihat(!lihat)}
                aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-tinta/65 hover:bg-black/5"
              >
                {lihat ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {mode === "daftar" && <p id="sandi-info" className="mt-1 text-xs text-tinta/65">Campur huruf & angka supaya lebih aman.</p>}
          </div>
          {pesan && <p role="alert" className="rounded-xl bg-cabai-500/10 px-3 py-2 text-sm font-semibold text-cabai-600">{pesan}</p>}
          <button className="tombol w-full" disabled={proses}>{proses ? "Sebentar..." : mode === "daftar" ? "Buat akun gratis" : "Masuk"}</button>
        </form>
      </div>
      <p className="mt-4 text-center text-xs text-tinta/65">Data usahamu hanya bisa dilihat oleh kamu sendiri.</p>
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
