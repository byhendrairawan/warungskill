"use client";
// Pembeli dari landing page membawa kode aktivasi di belakang tanda # (lihat lib/aktivasi.ts).
// Dengan kode itu tombol "Buat kata sandi" muncul di sini begitu pembayaran terkonfirmasi.
import Link from "next/link";
import { useEffect, useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";

const JEDA_MS = 3000;
const MAKS_TUNGGU_MS = 3 * 60_000;
const SIMPAN = "ws_kode_aktivasi";

type Tahap = "cek" | "menunggu" | "siap" | "sudah" | "lewat_email";

function ambilKode(): string | null {
  const k = new URLSearchParams(location.hash.slice(1)).get("k");
  try {
    if (k) {
      sessionStorage.setItem(SIMPAN, k);
      history.replaceState(null, "", location.pathname + location.search); // jangan tertinggal di riwayat browser
    }
    return k ?? sessionStorage.getItem(SIMPAN);
  } catch {
    return k;
  }
}

export function Aktivasi() {
  const [tahap, setTahap] = useState<Tahap>("cek");
  const [link, setLink] = useState("");

  useEffect(() => {
    const kode = ambilKode();
    if (!kode) {
      setTahap("lewat_email");
      return;
    }
    let batal = false;
    let timer: ReturnType<typeof setTimeout>;
    const mulai = Date.now();
    setTahap("menunggu");
    const cek = async () => {
      let d: { status?: string; link?: string } = {};
      try {
        const r = await fetch("/api/aktivasi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kode }) });
        d = await r.json();
      } catch {} // sinyal putus: coba lagi di putaran berikutnya
      if (batal) return;
      if (d.status === "siap" && d.link) {
        setLink(d.link);
        setTahap("siap");
      } else if (d.status === "sudah") setTahap("sudah");
      // "tidak_dikenal" bisa berarti pendaftaran kode masih di jalan, jadi tetap dicoba sampai batas waktu
      else if (Date.now() - mulai > MAKS_TUNGGU_MS) setTahap("lewat_email");
      else timer = setTimeout(cek, JEDA_MS);
    };
    void cek();
    return () => {
      batal = true;
      clearTimeout(timer);
    };
  }, []);

  if (tahap === "cek" || tahap === "menunggu")
    return (
      <p role="status" className="flex items-center justify-center gap-2 rounded-2xl bg-brand-50 p-4 text-sm font-semibold">
        <Loader2 size={18} className="animate-spin" /> Menyiapkan aksesmu, jangan tutup halaman ini.
      </p>
    );
  if (tahap === "siap")
    return (
      <div className="w-full space-y-2" role="status">
        <p className="text-sm text-teks-2">Aksesmu sudah siap. Buat kata sandi, lalu kamu langsung masuk ke app.</p>
        <a href={link} className="tombol w-full"><KeyRound size={18} /> Buat kata sandi</a>
      </div>
    );
  if (tahap === "sudah")
    return (
      <div className="w-full space-y-2" role="status">
        <p className="text-sm text-teks-2">Email ini sudah punya akses. Masuk dengan kata sandi yang sudah kamu buat.</p>
        <Link href="/masuk" className="tombol w-full">Masuk ke WarungSkill</Link>
      </div>
    );
  return (
    <div className="w-full space-y-3" role="status">
      <p className="text-sm text-teks-2">
        Link untuk membuat kata sandi dikirim ke email yang kamu isi saat checkout. Belum masuk dalam beberapa menit? Kirim ulang, atau hubungi admin.
      </p>
      <Link href="/masuk?mode=aktifkan" className="tombol w-full">Kirim ulang ke email</Link>
    </div>
  );
}
