"use client";
import { pesanGalat } from "@/lib/galat";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan } from "@/components/TabJualan";
import { FotoMenu, GagalMuat, Memuat, NumInput, PerluMasuk } from "@/components/ui";
import { ambil, db } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import { AngkaMuat } from "@/components/AngkaMuat";
import { angka, rupiah } from "@/lib/hitung";
import { tglLokal, type Menu, type Penjualan } from "@/lib/menu";
import { Minus, Plus, Settings2, Save, Wallet, CalendarDays, Store, ListOrdered, CloudOff, Check, X, CheckCircle2, AlertTriangle, UtensilsCrossed } from "lucide-react";
import { AksiJudul, Kosong, Kotak, Segmen, Tombol } from "@/components/dasar";
import { useKonfirmasi } from "@/components/Umpan";
import { bacaMenuCache, galatJaringan, kirimHari, muatHari, simpanMenuCache, tambahHari, tambahTertunda, tertundaUntuk, type CatatanTertunda } from "@/lib/antrean";
import { bacaTarget } from "@/lib/target";

export default function CatatJualan() {
  const { user, siap } = useAuth();
  const [menu, setMenu] = useState<Menu[] | null>(null);
  const [tgl, setTgl] = useState(tglLokal());
  const [qty, setQtyRaw] = useState<Record<string, number>>({});
  const [riwayat, setRiwayat] = useState<Penjualan[]>([]);
  // Kabar terakhir (tersimpan / galat / offline) tampil di bar bawah, tidak lagi menggantikan label tombol
  const [status, setStatusRaw] = useState<{ teks: string; jenis: "sukses" | "galat" | "info" } | null>(null);
  const setStatus = (teks: string, jenis: "sukses" | "galat" | "info" = "info") => setStatusRaw(teks ? { teks, jenis } : null);
  // Rekap: angka sudah diubah tapi belum disimpan? Untuk tanda di layar & mencegah perubahan hilang diam-diam
  const [kotor, setKotor] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const setQty = (q: Record<string, number>) => { setQtyRaw(q); setStatusRaw(null); setKotor(true); };
  const konfirmasi = useKonfirmasi();
  const tglTerakhir = useRef<string | null>(null);

  const [galat, setGalat] = useState("");
  // Catatan tanggal terpilih sudah termuat? Selama belum, tombol simpan dikunci: menyimpan di atas
  // data yang gagal dimuat akan MENGHAPUS catatan hari itu yang sudah ada.
  const [tglSiap, setTglSiap] = useState<string | null>(null);
  const [ulang, setUlang] = useState(0);
  const [dariCache, setDariCache] = useState(false); // menu dari salinan di HP (offline)
  const [mode, setMode] = useState<"kasir" | "rekap">("kasir");
  const [keranjang, setKeranjang] = useState<Record<string, number>>({});
  const [diterima, setDiterima] = useState(0);
  const [tertunda, setTertunda] = useState<CatatanTertunda | null>(null);
  const [targetUntung, setTargetUntung] = useState(0);
  useEffect(() => {
    try {
      const m = localStorage.getItem("ws_mode_jualan");
      if (m === "rekap" || m === "kasir") setMode(m);
    } catch {}
    setTargetUntung(bacaTarget()?.untung ?? 0);
    // Catatan offline yang sudah terkirim (oleh penyinkron di latar) -> muat ulang angka
    const segar = () => setUlang((n) => n + 1);
    window.addEventListener("ws:jualan-terkirim", segar);
    return () => window.removeEventListener("ws:jualan-terkirim", segar);
  }, []);
  // Pindah tanggal/mode memuat ulang angka dari server. Bila rekap belum disimpan, tanya dulu.
  const bolehBuang = async () => !kotor || (await konfirmasi({ judul: "Buang perubahan rekap?", isi: "Angka yang kamu ubah di tanggal ini belum disimpan.", aksi: "Buang", batal: "Kembali", bahaya: true }));
  const pilihTgl = async (t: string) => {
    if (t === tgl || !(await bolehBuang())) return;
    setKotor(false);
    setTgl(t);
  };
  const gantiMode = async (m: "kasir" | "rekap") => {
    if (m === mode) return;
    if (m === "kasir" && tgl !== tglLokal() && !(await bolehBuang())) return;
    if (m === "kasir" && tgl !== tglLokal()) setKotor(false);
    setMode(m);
    if (m === "kasir") setTgl(tglLokal());
    try {
      localStorage.setItem("ws_mode_jualan", m);
    } catch {}
  };

  const muat = useCallback(async () => {
    setGalat("");
    const awal = new Date();
    awal.setDate(awal.getDate() - 6);
    try {
      const m = ((await ambil((sb) => sb.from("menu").select("*").order("urutan").order("created_at"))) as Menu[]) ?? [];
      setMenu(m);
      simpanMenuCache(m);
      setDariCache(false);
    } catch (e) {
      // Offline: pakai daftar menu terakhir yang tersimpan di HP supaya kasir tetap bisa dipakai
      const c = galatJaringan(e) ? bacaMenuCache() : null;
      if (c) {
        setMenu(c);
        setDariCache(true);
        return;
      }
      return setGalat(pesanGalat(e, "Gagal memuat menu"));
    }
    // Grafik 7 hari hanya pelengkap: bila gagal, catat jualan tetap bisa dipakai
    ambil((sb) => sb.from("penjualan").select("*").gte("tanggal", tglLokal(awal)).order("tanggal"))
      .then((p) => setRiwayat((p as Penjualan[]) ?? []))
      .catch((e) => laporGalat(e, "jualan:riwayat-7-hari"));
  }, []);

  useEffect(() => {
    if (user) muat();
  }, [user, muat]);

  useEffect(() => {
    if (!user) return;
    let batal = false; // abaikan jawaban lama bila tanggal sudah diganti lagi
    // Kabar "Tersimpan" tetap tampil saat memuat ulang tanggal yang sama; dihapus bila tanggal berganti
    if (tglTerakhir.current !== tgl) setStatusRaw(null);
    tglTerakhir.current = tgl;
    setKotor(false);
    setTglSiap(null);
    setTertunda(tertundaUntuk(tgl, user.id));
    db()
      .then((sb) => muatHari(sb, tgl))
      .then((q) => {
        if (batal) return;
        setQtyRaw(q);
        setTglSiap(tgl);
      })
      .catch((e) => {
        if (batal) return;
        if (galatJaringan(e)) setStatusRaw({ teks: "Offline: pakai mode Kasir, catatan disimpan di HP dulu.", jenis: "info" });
        else setStatusRaw({ teks: pesanGalat(e, "Gagal memuat catatan tanggal ini"), jenis: "galat" });
      });
    return () => { batal = true; };
  }, [tgl, user, ulang]);

  // App dibiarkan terbuka melewati tengah malam: mode Kasir pindah ke tanggal baru saat dibuka lagi
  useEffect(() => {
    if (mode !== "kasir") return;
    const cek = () => {
      if (document.visibilityState === "visible") setTgl((t) => (t === tglLokal() ? t : tglLokal()));
    };
    document.addEventListener("visibilitychange", cek);
    const jam = setInterval(cek, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", cek);
      clearInterval(jam);
    };
  }, [mode]);

  useEffect(() => {
    if (!kotor) return;
    const tahan = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", tahan);
    return () => window.removeEventListener("beforeunload", tahan);
  }, [kotor]);

  if (siap && !user) return <main><Header judul="Catat Jualan" /><PerluMasuk pesan="Masuk untuk mencatat jualan harian" ikon={Wallet} manfaat={["Untung harian dihitung otomatis", "Lihat menu paling laku", "Catat dalam beberapa ketukan, cocok di dapur"]} /></main>;
  if (galat) return <main><Header judul="Catat Jualan" /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!menu) return <main><Header judul="Catat Jualan" /><Memuat /></main>;

  const q = (id: string) => (qty[id] ?? 0) + (tertunda?.tambah[id] ?? 0);
  const omzet = menu.reduce((s, m) => s + q(m.id) * m.harga, 0);
  const modal = menu.reduce((s, m) => s + q(m.id) * m.modal, 0);

  const siapSimpan = tglSiap === tgl;
  const simpan = async () => {
    if (!siapSimpan) return setUlang((n) => n + 1); // muat ulang catatan tanggal ini dulu
    setMenyimpan(true);
    setStatusRaw(null);
    try {
      await kirimHari(await db(), tgl, qty, menu);
      setUlang((n) => n + 1);
      muat();
      setStatus(`Tersimpan pukul ${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`, "sukses");
    } catch (e) {
      setStatus(pesanGalat(e), "galat");
    } finally {
      setMenyimpan(false);
    }
  };

  // Kasir: tiap transaksi menambah porsi hari ini. Gagal karena sinyal -> disimpan di HP & dikirim otomatis nanti.
  const isiKeranjang = Object.entries(keranjang).filter(([, n]) => n > 0);
  const totalKeranjang = isiKeranjang.reduce((s, [id, n]) => s + n * (menu.find((m) => m.id === id)?.harga ?? 0), 0);
  const selesaiTransaksi = async () => {
    if (!isiKeranjang.length) return;
    const hariIni = tglLokal();
    const tambah = Object.fromEntries(isiKeranjang);
    const ringkas = menu.filter((m) => tambah[m.id]);
    const simpanOffline = (pesan: string) => {
      tambahTertunda(hariIni, tambah, ringkas, user?.id);
      setTertunda(tertundaUntuk(hariIni, user?.id));
      setStatus(pesan, "info");
      if (navigator.onLine) window.dispatchEvent(new Event("ws:sinkron-jualan")); // coba kirim sekarang juga
    };
    setKeranjang({});
    setDiterima(0);
    if (dariCache) return simpanOffline("Tersimpan di HP. Dikirim otomatis begitu internet tersambung.");
    // Tampilkan langsung, lalu simpan. Penambahan dihitung dari data server terbaru & diantrekan,
    // jadi transaksi yang diketuk beruntun (atau dari HP lain) tidak saling menimpa.
    if (tglSiap === hariIni) setQtyRaw((q) => { const b = { ...q }; for (const [id, n] of isiKeranjang) b[id] = (b[id] ?? 0) + n; return b; });
    setStatus("Menyimpan...");
    try {
      const total = await tambahHari(await db(), hariIni, tambah, ringkas);
      if (tgl === hariIni) {
        setQtyRaw((q) => ({ ...q, ...total }));
        setTglSiap(hariIni);
      }
      setStatus(`Transaksi ${rupiah(totalKeranjang)} tercatat`, "sukses");
      muat();
    } catch (e) {
      if (tglSiap === hariIni) setQtyRaw((q) => { const b = { ...q }; for (const [id, n] of isiKeranjang) b[id] = Math.max(0, (b[id] ?? 0) - n); return b; });
      if (galatJaringan(e)) simpanOffline("Sinyal putus. Transaksi disimpan di HP & dikirim otomatis nanti.");
      else setStatus(pesanGalat(e), "galat");
    }
  };
  const tambahKeranjang = (id: string, n: number) => {
    setStatusRaw(null);
    setKeranjang((k) => ({ ...k, [id]: Math.max(0, (k[id] ?? 0) + n) }));
  };

  const ubahQty = (id: string, n: number) => setQty({ ...qty, [id]: Math.min(100000, Math.max(0, Math.round(n) || 0)) });

  // Grafik 7 hari
  const hari = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const k = tglLokal(d);
    const rows = riwayat.filter((r) => r.tanggal === k);
    const o = rows.reduce((s, r) => s + r.jumlah * Number(r.harga), 0);
    const u = rows.reduce((s, r) => s + r.jumlah * (Number(r.harga) - Number(r.modal)), 0);
    return { k, label: d.toLocaleDateString("id-ID", { weekday: "short" }), o, u };
  });
  const maks = Math.max(1, ...hari.map((h) => h.o));
  const totalU7 = hari.reduce((s, h) => s + h.u, 0);

  const untungHari = omzet - modal;
  const kembalian = diterima - totalKeranjang;
  const jumlahTertunda = tertunda ? Object.values(tertunda.tambah).reduce((a, b) => a + b, 0) : 0;
  const tombolUang = Array.from(new Set([totalKeranjang, ...[10000, 20000, 50000, 100000].filter((x) => x > totalKeranjang)])).slice(0, 4);

  const porsiHari = menu.reduce((s, m) => s + q(m.id), 0);
  const IkonStatus = status?.jenis === "sukses" ? CheckCircle2 : status?.jenis === "galat" ? AlertTriangle : null;
  const pesanStatus = status && (
    <>
      {IkonStatus && <IkonStatus size={16} className={`shrink-0 ${status.jenis === "sukses" ? "text-kunyit-400" : "text-[#FFB3B5]"}`} aria-hidden />}
      <span>{status.teks}</span>
    </>
  );
  const pilihTgl7 = [...hari].reverse();

  return (
    <main>
      <Header judul="Catat Jualan" kanan={<AksiJudul href="/jualan/menu" ikon={Settings2} label="Atur menu jualan">Menu</AksiJudul>} />
      <TabJualan />

      {(dariCache || jumlahTertunda > 0) && (
        <div className="mb-3">
          <Kotak nada="peringatan" role="status">
            <span className="flex items-center gap-1.5"><CloudOff size={14} aria-hidden className="shrink-0" />{jumlahTertunda > 0 ? `${jumlahTertunda} porsi tersimpan di HP, dikirim otomatis begitu internet tersambung.` : "Offline: memakai daftar menu yang tersimpan di HP."}</span>
          </Kotak>
        </div>
      )}

      <div className="mb-4">
        <Segmen label="Cara mencatat" pilihan={[{ k: "kasir", t: "Kasir cepat", ikon: Store }, { k: "rekap", t: "Rekap harian", ikon: ListOrdered }]} nilai={mode} ubah={gantiMode} />
      </div>

      {menu.length === 0 ? (
        <Kosong ikon={UtensilsCrossed} judul="Belum ada menu jualan" teks={<>Tambahkan menu dan harganya dulu, atau buka resep lalu tekan &quot;Jadikan menu jualan&quot;.</>} aksi={<Tombol href="/jualan/menu" ikon={Plus}>Tambah menu</Tombol>} />
      ) : mode === "kasir" ? (
        <>
          <section aria-label="Ringkasan hari ini" className="kartu flex items-start justify-between gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm text-teks-2">Untung hari ini</p>
              <p className={`text-angka font-extrabold ${untungHari < 0 ? "text-bahaya" : "text-untung"}`}><AngkaMuat teks={rupiah(untungHari)} maks={1.5} /></p>
              <p className="mt-0.5 text-sm text-teks-2">Uang masuk {rupiah(omzet)} · {angka(porsiHari)} porsi</p>
            </div>
            {targetUntung > 0 ? (
              <Link href="/jualan/target" className="w-28 shrink-0 pt-1 text-right">
                <p className="text-caption text-teks-2">Target {rupiah(targetUntung)}</p>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-kertas" role="progressbar" aria-label="Kemajuan target harian" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, Math.round((untungHari / targetUntung) * 100)))}>
                  <div className="h-full rounded-full bg-untung transition-[width]" style={{ width: `${Math.min(100, Math.max(0, (untungHari / targetUntung) * 100))}%` }} />
                </div>
                <p className="mt-1 text-caption font-bold">{untungHari >= targetUntung ? "Tercapai!" : `Kurang ${rupiah(targetUntung - untungHari)}`}</p>
              </Link>
            ) : (
              <Link href="/jualan/target" className="-mr-2 flex min-h-11 shrink-0 items-center rounded-full px-2 text-right text-sm font-bold text-brand-700 active:bg-brand-50">Pasang target</Link>
            )}
          </section>

          {/* Layar lebar: menu di kiri, panel transaksi menempel di kanan */}
          <div className="lg:mt-5 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-5">
          <div>
          <div className="mt-5 flex items-baseline justify-between gap-2 lg:mt-0">
            <h2 className="text-base font-extrabold">Pilih menu</h2>
            <p className="text-caption text-teks-3">Ketuk menu yang dibeli, lalu Selesai</p>
          </div>
          <ul className="mt-2 grid grid-cols-2 gap-2.5 min-[480px]:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4">
            {menu.map((m) => {
              const n = keranjang[m.id] ?? 0;
              return (
                <li key={m.id} className="relative">
                  <button type="button" onClick={() => tambahKeranjang(m.id, 1)} aria-label={`Tambah ${m.nama}, ${rupiah(m.harga)}${n ? `, sudah ${n}` : ""}`} className={`kartu flex w-full flex-col items-start gap-1.5 p-3 text-left transition active:scale-[.97] ${n ? "bg-brand-50 ring-2 ring-brand-600" : ""}`}>
                    <FotoMenu m={m} />
                    <span className="mt-0.5 line-clamp-2 h-[2.5em] w-full text-sm font-bold leading-tight">{m.nama}</span>
                    <span className="w-full font-extrabold text-brand-700"><AngkaMuat teks={rupiah(m.harga)} maks={1} /></span>
                    <span className="text-caption text-teks-3">Hari ini: {angka(q(m.id))}</span>
                  </button>
                  {n > 0 && (
                    <span className="absolute top-2 right-2 flex items-center gap-1">
                      <button type="button" aria-label={`Kurangi ${m.nama}`} onClick={() => tambahKeranjang(m.id, -1)} className="grid size-11 place-items-center rounded-full bg-white text-tinta ring-1 ring-garis active:scale-90"><Minus size={16} /></button>
                      <span aria-hidden className="grid size-11 place-items-center rounded-full bg-brand-600 text-base font-extrabold text-white">{n}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          </div>

          <section aria-label="Transaksi" className="sticky bottom-[92px] z-10 mt-4 rounded-3xl bg-brand-900 p-4 text-white shadow-angkat lg:top-20 lg:bottom-auto lg:mt-0">
            <h2 className="mb-2 hidden text-base font-extrabold lg:block">Transaksi</h2>
            {isiKeranjang.length === 0 ? (
              <p role="status" className="flex items-center justify-center gap-2 text-center text-sm text-white/80 lg:justify-start lg:text-left">{pesanStatus || "Belum ada menu di transaksi ini"}</p>
            ) : (
              <>
                {/* Layar lebar: rincian per menu */}
                <ul className="mb-3 hidden divide-y divide-white/10 text-sm lg:block">
                  {isiKeranjang.map(([id, n]) => {
                    const m = menu.find((x) => x.id === id);
                    return <li key={id} className="flex justify-between gap-2 py-1.5"><span className="min-w-0 truncate">{n}× {m?.nama ?? ""}</span><span className="shrink-0 tabular-nums">{rupiah(n * Number(m?.harga ?? 0))}</span></li>;
                  })}
                </ul>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate text-sm text-white/75 lg:hidden">{isiKeranjang.map(([id, n]) => `${n}× ${menu.find((m) => m.id === id)?.nama ?? ""}`).join(", ")}</span>
                  <span className="hidden text-sm text-white/75 lg:inline">Total</span>
                  <span className="shrink-0 text-2xl font-extrabold">{rupiah(totalKeranjang)}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Uang diterima">
                  {tombolUang.map((u) => (
                    <button key={u} type="button" aria-pressed={diterima === u} onClick={() => setDiterima(u)} className={`min-h-11 rounded-full px-3.5 text-sm font-bold transition ${diterima === u ? "bg-white text-tinta" : "bg-white/10 text-white active:bg-white/20"}`}>{u === totalKeranjang ? "Uang pas" : rupiah(u)}</button>
                  ))}
                </div>
                {diterima > 0 && <p className="mt-2 text-sm">Kembalian: <b className={kembalian < 0 ? "text-[#FFB3B5]" : "text-kunyit-400"}>{kembalian < 0 ? `kurang ${rupiah(-kembalian)}` : rupiah(kembalian)}</b></p>}
                <div className="mt-3 grid grid-cols-[auto_1fr] gap-2">
                  <button type="button" aria-label="Batalkan transaksi" onClick={() => { setKeranjang({}); setDiterima(0); }} className="grid size-12 place-items-center rounded-full bg-white/10 active:bg-white/20"><X size={20} /></button>
                  <Tombol penuh ikon={Check} onClick={selesaiTransaksi}>Selesai</Tombol>
                </div>
              </>
            )}
          </section>
          </div>
        </>
      ) : (
        <>
          <section aria-labelledby="judul-7hari" className="kartu p-4">
            <div className="flex items-end justify-between gap-2">
              <div>
                <h2 id="judul-7hari" className="text-sm font-bold">7 hari terakhir</h2>
                <p className="text-caption text-teks-2">{totalU7 < 0 ? "Rugi" : "Untung"} bersih {rupiah(Math.abs(totalU7))}</p>
              </div>
              <div className="flex gap-3 text-caption text-teks-2">
                <span className="flex items-center gap-1"><i className="size-2.5 rounded-sm bg-brand-200" />Uang masuk</span>
                <span className="flex items-center gap-1"><i className="size-2.5 rounded-sm bg-untung" />Untung</span>
              </div>
            </div>
            <div className="mt-3 flex h-32 items-end gap-2">
              {hari.map((h) => (
                <button key={h.k} type="button" onClick={() => pilihTgl(h.k)} aria-label={`Pilih ${h.label}, uang masuk ${rupiah(h.o)}`} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${h.k}: ${rupiah(h.o)}`}>
                  <div className="relative w-full flex-1">
                    <div className={`absolute inset-x-0 bottom-0 rounded-t-md transition-colors ${h.k === tgl ? "bg-brand-500/45" : "bg-brand-200"}`} style={{ height: `${(h.o / maks) * 100}%` }} />
                    <div className="absolute inset-x-1 bottom-0 rounded-t-md bg-untung" style={{ height: `${(Math.max(0, h.u) / maks) * 100}%` }} />
                  </div>
                  <span className={`text-caption ${h.k === tgl ? "font-bold text-brand-700" : "text-teks-3"}`}>{h.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="judul-tgl" className="mt-5">
            <div className="flex items-center justify-between">
              <h2 id="judul-tgl" className="text-base font-extrabold">Catat untuk</h2>
              <label className="relative flex min-h-11 items-center gap-1.5 rounded-full px-1 text-sm font-bold text-brand-700">
                <CalendarDays size={16} aria-hidden />
                {new Date(tgl + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                <input aria-label="Pilih tanggal lain" type="date" className="absolute inset-0 w-full opacity-0" value={tgl} max={tglLokal()} onChange={(e) => e.target.value && pilihTgl(e.target.value)} />
              </label>
            </div>
            <div className="gulir-x -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
              {pilihTgl7.map((h, i) => {
                const aktif = h.k === tgl;
                return (
                  <button key={h.k} type="button" aria-pressed={aktif} onClick={() => pilihTgl(h.k)} className={`flex min-h-[60px] w-[58px] shrink-0 flex-col items-center justify-center rounded-2xl text-caption font-bold transition active:scale-95 ${aktif ? "bg-brand-600 text-white" : "bg-white ring-1 ring-garis"}`}>
                    <span className={aktif ? "text-white/90" : "text-teks-3"}>{i === 0 ? "Hari ini" : h.label}</span>
                    <span className="text-lg leading-tight font-extrabold">{Number(h.k.slice(8))}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <ul className="mt-4 space-y-2">
            {menu.map((m) => (
              <li key={m.id} className="kartu flex items-center gap-3 p-3">
                <FotoMenu m={m} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{m.nama}</p>
                  <p className="text-caption text-teks-2">{rupiah(m.harga)} · {m.harga < m.modal ? `rugi ${rupiah(m.modal - m.harga)}` : `untung ${rupiah(m.harga - m.modal)}`}{tertunda?.tambah[m.id] ? ` · +${tertunda.tambah[m.id]} di HP` : ""}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" aria-label={`Kurangi ${m.nama}`} disabled={!siapSimpan} className="grid size-11 place-items-center rounded-full bg-kertas text-tinta transition active:scale-90 disabled:opacity-40" onClick={() => ubahQty(m.id, (qty[m.id] ?? 0) - 1)}><Minus size={16} /></button>
                  <NumInput label={`Jumlah ${m.nama} terjual`} desimal={false} onFocus={(e) => e.currentTarget.select()} className="h-11 w-14 rounded-2xl border border-garis bg-white text-center text-base font-extrabold outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:opacity-60" placeholder="0" value={qty[m.id] ?? 0} disabled={!siapSimpan} onChange={(n) => ubahQty(m.id, n)} />
                  <button type="button" aria-label={`Tambah ${m.nama}`} disabled={!siapSimpan} className="grid size-11 place-items-center rounded-full bg-brand-600 text-white transition active:scale-90 disabled:opacity-40" onClick={() => ubahQty(m.id, (qty[m.id] ?? 0) + 1)}><Plus size={16} /></button>
                </div>
              </li>
            ))}
          </ul>
          <section aria-label="Total rekap" className="sticky bottom-[92px] z-10 mt-4 rounded-3xl bg-brand-900 p-4 text-white shadow-angkat lg:bottom-4">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div><p className="text-caption text-white/70">Uang masuk</p><p className="font-extrabold"><AngkaMuat teks={rupiah(omzet)} maks={1} /></p></div>
              <div><p className="text-caption text-white/70">Modal</p><p className="font-extrabold"><AngkaMuat teks={rupiah(modal)} maks={1} /></p></div>
              <div><p className="text-caption text-white/70">Untung</p><p className={`font-extrabold ${omzet - modal < 0 ? "text-[#FFB3B5]" : "text-kunyit-400"}`}><AngkaMuat teks={rupiah(omzet - modal)} maks={1} /></p></div>
            </div>
            <p role="status" className="flex items-center justify-center gap-1.5 text-center text-caption text-white/85 [&:not(:empty)]:mt-2">
              {kotor ? (<><span aria-hidden className="size-2 shrink-0 rounded-full bg-kunyit-400" />Ada perubahan yang belum disimpan</>) : pesanStatus || (!siapSimpan ? "Memuat catatan tanggal ini..." : null)}
            </p>
            <Tombol penuh ikon={Save} memuat={menyimpan || (!siapSimpan && !status)} onClick={simpan} className="mt-2">
              {siapSimpan ? "Simpan catatan" : status ? "Muat ulang catatan" : "Memuat catatan"}
            </Tombol>
          </section>
        </>
      )}
    </main>
  );
}
