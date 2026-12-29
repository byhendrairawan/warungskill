"use client";
import { useEffect, useState } from "react";
import { Header } from "@/components/Nav";
import { bacaSetelan, cekPengingat, daftarSinkronBerkala, didukung, kirimKeSW, mintaIzin, tulisSetelan, type SetelanPengingat } from "@/lib/pengingat";
import { bisaPasang, dengarPasang, iPhone, pasangSekarang, sudahTerpasang } from "@/lib/pasang";
import { BellRing, Smartphone, Check, Share } from "lucide-react";

export default function HalamanPengingat() {
  const [s, setS] = useState<SetelanPengingat | null>(null);
  const [izin, setIzin] = useState<string>("default");
  const [pesan, setPesan] = useState("");
  const [pasang, setPasang] = useState({ terpasang: false, bisa: false, ios: false });
  useEffect(() => {
    setS(bacaSetelan());
    setIzin(didukung() ? Notification.permission : "tidak-didukung");
    const cek = () => setPasang({ terpasang: sudahTerpasang(), bisa: bisaPasang(), ios: iPhone() });
    cek();
    return dengarPasang(cek);
  }, []);
  if (!s) return <main className="halaman-sempit"><Header judul="Pengingat & App" kembali="/akun" /></main>;

  const simpan = (baru: SetelanPengingat) => {
    setS(baru);
    tulisSetelan(baru);
    kirimKeSW();
  };
  const nyalakan = async () => {
    const h = await mintaIzin();
    setIzin(h);
    if (h !== "granted") return setPesan(h === "denied" ? "Izin notifikasi ditolak. Buka pengaturan browser > Situs > Notifikasi untuk mengizinkan." : "Browser ini belum mendukung notifikasi. Coba Chrome di Android.");
    simpan({ ...s, aktif: true });
    await daftarSinkronBerkala();
    setPesan("Pengingat menyala.");
  };
  const coba = async () => {
    const reg = await navigator.serviceWorker?.ready.catch(() => null);
    const isi = { body: "Begini tampilan pengingat dari WarungSkill.", icon: "/ikon-192.png", tag: "coba" };
    try {
      if (reg) await reg.showNotification("Contoh pengingat", isi);
      else new Notification("Contoh pengingat", isi);
      setPesan("Notifikasi contoh dikirim.");
    } catch {
      setPesan("Notifikasi belum bisa tampil di perangkat ini.");
    }
    cekPengingat().catch(() => {});
  };

  return (
    <main className="halaman-sempit">
      <Header judul="Pengingat & App" kembali="/akun" />

      <section className="kartu p-4">
        <h2 className="flex items-center gap-2 font-extrabold"><Smartphone size={18} className="text-brand-700" />Pasang di HP</h2>
        {pasang.terpasang ? (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-sukses"><Check size={16} />Sudah terpasang dan dibuka sebagai app.</p>
        ) : pasang.bisa ? (
          <>
            <p className="mt-1 text-sm text-teks-2">Muncul di layar utama seperti app biasa, terbuka lebih cepat, dan tetap jalan saat offline.</p>
            <button type="button" className="tombol mt-3 w-full" onClick={() => pasangSekarang()}>Pasang sekarang</button>
          </>
        ) : pasang.ios ? (
          <p className="mt-1 text-sm text-teks-2">Di Safari, ketuk <Share size={14} className="inline align-[-2px]" aria-label="Bagikan" /> lalu <b>Tambah ke Layar Utama</b>.</p>
        ) : (
          <p className="mt-1 text-sm text-teks-2">Buka app ini di Chrome (Android) lalu pilih menu ⋮ → <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>.</p>
        )}
      </section>

      <section className="kartu mt-4 p-4">
        <h2 className="flex items-center gap-2 font-extrabold"><BellRing size={18} className="text-brand-700" />Pengingat</h2>
        {izin === "tidak-didukung" ? (
          <p className="mt-1 text-sm text-teks-2">Browser ini belum mendukung notifikasi. Di iPhone, pasang app ke layar utama dulu (iOS 16.4 ke atas).</p>
        ) : !s.aktif || izin !== "granted" ? (
          <>
            <p className="mt-1 text-sm text-teks-2">Diingatkan catat jualan tiap malam, dan pesanan PO sore sebelum hari ambil & pagi harinya.</p>
            <button type="button" className="tombol mt-3 w-full" onClick={nyalakan}><BellRing size={18} />Nyalakan pengingat</button>
          </>
        ) : (
          <div className="mt-2 space-y-3">
            <label className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">Ingatkan catat jualan jam</span>
              <input type="time" className="input w-32 py-2" value={s.jamCatat} onChange={(e) => e.target.value && simpan({ ...s, jamCatat: e.target.value })} />
            </label>
            <label className="flex min-h-11 items-center justify-between gap-3">
              <span className="text-sm font-semibold">Ingatkan pesanan PO</span>
              <input type="checkbox" className="size-6 accent-brand-600" checked={s.po} onChange={(e) => simpan({ ...s, po: e.target.checked })} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="tombol-2" onClick={coba}>Coba notifikasi</button>
              <button type="button" className="tombol-2 text-bahaya" onClick={() => { simpan({ ...s, aktif: false }); setPesan("Pengingat dimatikan."); }}>Matikan</button>
            </div>
          </div>
        )}
        {pesan && <p role="status" className="mt-2 text-sm font-semibold text-teks-2">{pesan}</p>}
        <p className="mt-3 text-caption text-teks-3">Pengingat muncul saat app dibuka atau berjalan di latar. Di Android dengan app terpasang, pengingat juga bisa muncul walau app tertutup (diatur otomatis oleh Chrome, waktunya bisa sedikit bergeser).</p>
      </section>
    </main>
  );
}
