"use client";
// Tujuan link aktivasi / atur ulang sandi dari email atau WA: pembeli membuat kata sandinya sendiri.
import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { db } from "@/lib/db";
import { Header } from "@/components/Nav";
import { kekuatanSandi } from "@/lib/sandi";

type Tahap = "memeriksa" | "isi" | "gagal" | "selesai";

export default function BuatSandi() {
  const [tahap, setTahap] = useState<Tahap>("memeriksa");
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [ulang, setUlang] = useState("");
  const [lihat, setLihat] = useState(false);
  const [pesan, setPesan] = useState("");
  const [proses, setProses] = useState(false);

  useEffect(() => {
    (async () => {
      const sb = await db();
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const q = new URLSearchParams(window.location.search);
      try {
        if (hash.get("error") || q.get("error")) throw new Error(hash.get("error_code") || q.get("error_code") || "link");
        if (hash.get("access_token") && hash.get("refresh_token")) {
          const { error } = await sb.auth.setSession({ access_token: hash.get("access_token")!, refresh_token: hash.get("refresh_token")! });
          if (error) throw error;
        } else if (q.get("token_hash")) {
          const tipe = q.get("type") === "invite" ? "invite" : "recovery";
          const { error } = await sb.auth.verifyOtp({ token_hash: q.get("token_hash")!, type: tipe });
          if (error) throw error;
        } else if (q.get("code")) {
          const { error } = await sb.auth.exchangeCodeForSession(q.get("code")!);
          if (error) throw error;
        }
        // Hapus token dari alamat supaya tidak tersimpan di riwayat browser
        window.history.replaceState(null, "", "/masuk/sandi");
        const { data } = await sb.auth.getUser();
        if (!data.user) throw new Error("tanpa sesi");
        setEmail(data.user.email ?? "");
        setTahap("isi");
      } catch (e) {
        setPesan(/expired|otp_expired/i.test(String((e as Error)?.message ?? e)) ? "Link sudah kedaluwarsa atau sudah pernah dipakai." : "Link tidak valid atau sudah pernah dipakai.");
        setTahap("gagal");
      }
    })();
  }, []);

  const kuat = kekuatanSandi(sandi);

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPesan("");
    if (kuat.galat) return setPesan(kuat.galat);
    if (sandi !== ulang) return setPesan("Kedua kata sandi belum sama.");
    setProses(true);
    const { error } = await (await db()).auth.updateUser({ password: sandi });
    setProses(false);
    if (error) return setPesan(/same|different/i.test(error.message) ? "Pakai kata sandi yang berbeda dari sebelumnya." : /weak|short|characters/i.test(error.message) ? "Kata sandi terlalu lemah." : "Gagal menyimpan. Coba lagi.");
    setTahap("selesai");
  };

  return (
    <main>
      <Header judul="Buat kata sandi" />
      <div className="kartu p-5">
        {tahap === "memeriksa" && <p role="status" className="text-sm font-semibold text-tinta/70">Memeriksa link…</p>}
        {tahap === "gagal" && (
          <div className="space-y-3 text-center">
            <p className="font-bold">{pesan}</p>
            <p className="text-sm text-tinta/75">Minta link baru dengan email yang kamu pakai saat membeli.</p>
            <Link href="/masuk?mode=lupa" className="tombol w-full">Minta link baru</Link>
          </div>
        )}
        {tahap === "selesai" && (
          <div className="space-y-3 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-untung-50 text-untung"><KeyRound size={28} /></span>
            <p className="text-lg font-extrabold">Kata sandi tersimpan</p>
            <p className="text-sm text-tinta/75">Mulai sekarang masuk dengan <b>{email}</b> dan kata sandi ini, di HP maupun laptop.</p>
            <Link href="/" className="tombol w-full">Mulai pakai WarungSkill</Link>
          </div>
        )}
        {tahap === "isi" && (
          <form onSubmit={simpan} className="space-y-3">
            <p className="text-sm text-tinta/75">Akun: <b>{email}</b></p>
            <div>
              <label htmlFor="sandi-baru" className="label">Kata sandi baru</label>
              <div className="relative">
                <input id="sandi-baru" type={lihat ? "text" : "password"} className="input pr-12" value={sandi} onChange={(e) => setSandi(e.target.value)} required minLength={8} autoComplete="new-password" aria-describedby="sandi-info" />
                <button type="button" onClick={() => setLihat(!lihat)} aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-tinta/65 hover:bg-black/5">
                  {lihat ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p id="sandi-info" className={`mt-1 text-xs ${sandi && kuat.galat ? "text-cabai-600" : "text-tinta/65"}`}>{sandi ? kuat.galat ?? "Kata sandi cukup kuat." : "Minimal 8 karakter, campur huruf dan angka."}</p>
            </div>
            <div>
              <label htmlFor="sandi-ulang" className="label">Ulangi kata sandi</label>
              <input id="sandi-ulang" type={lihat ? "text" : "password"} className="input" value={ulang} onChange={(e) => setUlang(e.target.value)} required autoComplete="new-password" />
            </div>
            {pesan && <p role="alert" className="rounded-2xl bg-cabai-500/10 px-3 py-2 text-sm font-semibold text-cabai-600">{pesan}</p>}
            <button className="tombol w-full" disabled={proses}>{proses ? "Menyimpan..." : "Simpan kata sandi"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
