"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Aktivasi, ambilKode, type Bukti } from "@/app/pembayaran/berhasil/Aktivasi";
import { Kotak } from "@/components/dasar";

export function AmbilAkses() {
  const [siap, setSiap] = useState(false);
  const [bukti, setBukti] = useState<Bukti | null>(null);
  const [isi, setIsi] = useState("");

  useEffect(() => {
    // /akses#p=<link pesanan> untuk dikirim lewat chat. Bagian setelah # tidak sampai ke log server.
    const p = new URLSearchParams(location.hash.slice(1)).get("p");
    if (p) {
      history.replaceState(null, "", location.pathname);
      setIsi(p);
      setBukti({ pesanan: p });
    } else {
      const kode = ambilKode();
      if (kode) setBukti({ kode });
    }
    setSiap(true);
  }, []);

  const formulir = (
    <form onSubmit={(e) => { e.preventDefault(); setBukti({ pesanan: isi }); }} className="space-y-3">
      <p className="text-sm text-teks-2">Tempel link pesananmu. Cari di email tagihan Scalev, chat WhatsApp dari toko, atau riwayat browser. Link berlaku 7 hari sejak pesanan dibuat.</p>
      <div>
        <label htmlFor="pesanan" className="label">Link pesanan</label>
        <input id="pesanan" className="input" inputMode="url" autoCapitalize="none" autoComplete="off" placeholder="https://kukinara.myscalev.com/o/..." value={isi} onChange={(e) => setIsi(e.target.value)} required />
      </div>
      <button className="tombol w-full">Ambil akses</button>
      <Link href="/masuk?mode=aktifkan" className="tombol-2 w-full">Tidak punya link? Kirim ke email</Link>
    </form>
  );

  if (!siap) return <p role="status" className="text-center text-sm font-semibold text-teks-2">Memuat</p>;
  if (!bukti) return formulir;
  return (
    <Aktivasi
      key={"pesanan" in bukti ? bukti.pesanan : "kode"}
      bukti={bukti}
      saatTidakAda={
        <div className="space-y-4">
          {"pesanan" in bukti && <Kotak nada="bahaya">Pesanan tidak ditemukan atau sudah lewat 7 hari. Periksa linknya, atau minta bantuan admin.</Kotak>}
          {formulir}
        </div>
      }
    />
  );
}
