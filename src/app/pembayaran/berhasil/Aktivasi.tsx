"use client";
// Tombol "Buat kata sandi" untuk pembeli yang baru bayar (lihat lib/aktivasi.ts).
// Bukti pembeliannya: kode di belakang tanda # dari landing page, kode yang tersimpan di browser ini,
// atau link pesanan yang ditempel di halaman /akses.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { KeyRound, Loader2 } from "lucide-react";
import { bacaBuktiTersimpan } from "@/lib/bukti-beli";

const JEDA_MS = 3000;
const MAKS_TUNGGU_MS = 3 * 60_000;
const SIMPAN = "ws_kode_aktivasi";

export type Bukti = { kode: string } | { pesanan: string };
type Tahap = "cek" | "menunggu" | "siap" | "sudah" | "belum_lunas" | "tidak_ada" | "galat";

/** Kode dari alamat (lalu disimpan 7 hari di browser ini), atau yang tersimpan sebelumnya */
export function ambilKode(): string | null {
  const k = new URLSearchParams(location.hash.slice(1)).get("k");
  if (k) history.replaceState(null, "", location.pathname + location.search); // jangan tertinggal di riwayat browser
  try {
    if (k) localStorage.setItem(SIMPAN, JSON.stringify({ k, t: Date.now() }));
    return k ?? bacaBuktiTersimpan(localStorage.getItem(SIMPAN));
  } catch {
    return k;
  }
}

function lupakanKode() {
  try {
    localStorage.removeItem(SIMPAN);
  } catch {}
}

export function Aktivasi({ bukti, saatTidakAda }: { bukti?: Bukti; saatTidakAda?: React.ReactNode }) {
  const [tahap, setTahap] = useState<Tahap>("cek");
  const [link, setLink] = useState("");
  const [putaran, setPutaran] = useState(0);
  const dipakai = useRef<Bukti | null>(null);
  const langsungForm = !!saatTidakAda;
  const ulang = useCallback(() => setPutaran((n) => n + 1), []);

  useEffect(() => {
    if (bukti) dipakai.current = bukti;
    else if (!dipakai.current) {
      const kode = ambilKode();
      dipakai.current = kode ? { kode } : null;
    }
    const b = dipakai.current;
    if (!b) {
      setTahap("tidak_ada");
      return;
    }
    let batal = false;
    let timer: ReturnType<typeof setTimeout>;
    const mulai = Date.now();
    setTahap("menunggu");
    const cek = async () => {
      let d: { status?: string; link?: string } = {};
      try {
        const r = await fetch("/api/aktivasi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
        d = await r.json();
      } catch {} // sinyal putus: coba lagi di putaran berikutnya
      if (batal) return;
      if (d.status === "siap" && d.link) {
        setLink(d.link);
        return setTahap("siap");
      }
      if (d.status === "sudah") {
        lupakanKode();
        return setTahap("sudah");
      }
      // Di /akses formulirnya langsung tampil. Tepat setelah bayar, "tidak_dikenal" bisa berarti
      // pendaftaran kodenya masih di jalan, jadi tetap dicoba sampai batas waktu.
      if (d.status === "tidak_dikenal" && langsungForm) return setTahap("tidak_ada");
      if (Date.now() - mulai > MAKS_TUNGGU_MS) return setTahap(d.status === "menunggu" ? "belum_lunas" : d.status === "tidak_dikenal" ? "tidak_ada" : "galat");
      timer = setTimeout(cek, JEDA_MS);
    };
    void cek();
    return () => {
      batal = true;
      clearTimeout(timer);
    };
  }, [bukti, putaran, langsungForm]);

  if (tahap === "cek" || tahap === "menunggu")
    return (
      <div role="status" className="w-full space-y-2 rounded-2xl bg-brand-50 p-4 text-sm">
        <p className="flex items-center justify-center gap-2 font-semibold"><Loader2 size={18} className="animate-spin" /> Memeriksa pembayaranmu</p>
        <p className="text-teks-2">Biasanya kurang dari satu menit. Transfer bank dicek admin dulu, jadi bisa lebih lama.</p>
      </div>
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
        <Link href="/masuk?mode=lupa" className="tombol-2 w-full">Lupa kata sandi</Link>
      </div>
    );
  if (tahap === "belum_lunas")
    return (
      <div className="w-full space-y-2" role="status">
        <p className="font-bold">Pembayaranmu belum terkonfirmasi</p>
        <p className="text-sm text-teks-2">Halaman ini boleh ditutup. Setelah pembayaran dikonfirmasi, buka <b>warungskill.vercel.app/akses</b> untuk membuat kata sandi.</p>
        <button type="button" onClick={ulang} className="tombol w-full">Cek lagi</button>
      </div>
    );
  if (tahap === "galat")
    return (
      <div className="w-full space-y-2" role="alert">
        <p className="text-sm text-teks-2">Aksesmu belum bisa diperiksa. Periksa sinyal, lalu coba lagi.</p>
        <button type="button" onClick={ulang} className="tombol w-full">Coba lagi</button>
      </div>
    );
  return (
    <>
      {saatTidakAda ?? (
        <div className="w-full space-y-3" role="status">
          <p className="text-sm text-teks-2">Satu langkah lagi: ambil aksesmu dengan link pesanan atau email yang kamu isi saat membeli.</p>
          <Link href="/akses" className="tombol w-full">Ambil akses</Link>
        </div>
      )}
    </>
  );
}
