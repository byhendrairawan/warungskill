"use client";
import { pesanGalat } from "@/lib/galat";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan } from "@/components/TabJualan";
import { FotoMenu, GagalMuat, Memuat, NumInput, PerluMasuk } from "@/components/ui";
import { ambil, db } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import { rupiah } from "@/lib/hitung";
import { tglLokal, type Menu, type Penjualan } from "@/lib/menu";
import { Minus, Plus, Settings2, Save, Wallet, CalendarDays, Store, ListOrdered, CloudOff, Check, X } from "lucide-react";
import { bacaMenuCache, galatJaringan, kirimHari, muatHari, simpanMenuCache, tambahHari, tambahTertunda, tertundaUntuk, type CatatanTertunda } from "@/lib/antrean";
import { bacaTarget } from "@/lib/target";

export default function CatatJualan() {
  const { user, siap } = useAuth();
  const [menu, setMenu] = useState<Menu[] | null>(null);
  const [tgl, setTgl] = useState(tglLokal());
  const [qty, setQtyRaw] = useState<Record<string, number>>({});
  const [riwayat, setRiwayat] = useState<Penjualan[]>([]);
  const [status, setStatusRaw] = useState("");
  const setStatus = (v: string) => setStatusRaw(v);
  const setQty = (q: Record<string, number>) => { setQtyRaw(q); setStatusRaw(""); };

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
  const gantiMode = (m: "kasir" | "rekap") => {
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
    setStatusRaw("");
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
        if (galatJaringan(e)) setStatusRaw("Offline: pakai mode Kasir, catatan disimpan di HP dulu.");
        else setStatusRaw(pesanGalat(e, "Gagal memuat catatan tanggal ini"));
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

  if (siap && !user) return <main><Header judul="Catat Jualan" /><PerluMasuk pesan="Masuk untuk mencatat jualan harian" ikon={Wallet} manfaat={["Untung harian dihitung otomatis", "Lihat menu paling laku", "Catat dalam beberapa ketukan, cocok di dapur"]} /></main>;
  if (galat) return <main><Header judul="Catat Jualan" /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!menu) return <main><Header judul="Catat Jualan" /><Memuat /></main>;

  const q = (id: string) => (qty[id] ?? 0) + (tertunda?.tambah[id] ?? 0);
  const omzet = menu.reduce((s, m) => s + q(m.id) * m.harga, 0);
  const modal = menu.reduce((s, m) => s + q(m.id) * m.modal, 0);

  const siapSimpan = tglSiap === tgl;
  const simpan = async () => {
    if (!siapSimpan) return setUlang((n) => n + 1); // muat ulang catatan tanggal ini dulu
    setStatus("Menyimpan...");
    try {
      await kirimHari(await db(), tgl, qty, menu);
      setStatus("Tersimpan");
      muat();
      setUlang((n) => n + 1);
    } catch (e) {
      setStatus(pesanGalat(e));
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
      setStatus(pesan);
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
      setStatus(`Transaksi ${rupiah(totalKeranjang)} tercatat`);
      muat();
    } catch (e) {
      if (tglSiap === hariIni) setQtyRaw((q) => { const b = { ...q }; for (const [id, n] of isiKeranjang) b[id] = Math.max(0, (b[id] ?? 0) - n); return b; });
      if (galatJaringan(e)) simpanOffline("Sinyal putus. Transaksi disimpan di HP & dikirim otomatis nanti.");
      else setStatus(pesanGalat(e));
    }
  };
  const tambahKeranjang = (id: string, n: number) => {
    setStatusRaw("");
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

  return (
    <main>
      <Header judul="Catat Jualan" kanan={<Link href="/jualan/menu" className="flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold shadow-lembut active:bg-kertas"><Settings2 size={16} />Menu</Link>} />
      <TabJualan />

      {(dariCache || jumlahTertunda > 0) && (
        <p role="status" className="mb-3 flex items-start gap-2 rounded-xl bg-kunyit-100 px-3 py-2 text-sm">
          <CloudOff size={16} className="mt-0.5 shrink-0" aria-hidden />
          <span>{jumlahTertunda > 0 ? `${jumlahTertunda} porsi tersimpan di HP, dikirim otomatis begitu internet tersambung.` : "Offline: memakai daftar menu yang tersimpan di HP."}</span>
        </p>
      )}

      <div role="tablist" aria-label="Cara mencatat" className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-kertas p-1">
        {([["kasir", "Kasir cepat", Store], ["rekap", "Rekap harian", ListOrdered]] as const).map(([k, t, Ik]) => (
          <button key={k} role="tab" aria-selected={mode === k} onClick={() => gantiMode(k)} className={`flex min-h-10 items-center justify-center gap-1.5 rounded-full text-sm font-bold transition-colors ${mode === k ? "bg-white text-tinta shadow-lembut" : "text-tinta/65"}`}>
            <Ik size={16} aria-hidden />{t}
          </button>
        ))}
      </div>

      {menu.length === 0 ? (
        <div className="kartu mt-4 p-5 text-center">
          <p className="font-semibold">Belum ada menu jualan</p>
          <p className="mt-1 text-sm text-tinta/70">Tambahkan menu dan harganya dulu, atau pilih dari resep lalu tekan &quot;Jadikan menu jualan&quot;.</p>
          <Link href="/jualan/menu" className="tombol mt-3">Tambah menu</Link>
        </div>
      ) : mode === "kasir" ? (
        <>
          <section aria-label="Ringkasan hari ini" className="kartu flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-xs text-tinta/70">Untung hari ini</p>
              <p className="text-2xl font-extrabold text-untung">{rupiah(untungHari)}</p>
              <p className="text-xs text-tinta/70">Uang masuk {rupiah(omzet)}</p>
            </div>
            {targetUntung > 0 ? (
              <Link href="/jualan/target" className="w-32 text-right">
                <p className="text-xs text-tinta/70">Target {rupiah(targetUntung)}</p>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-kertas" role="progressbar" aria-label="Kemajuan target harian" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((untungHari / targetUntung) * 100))}>
                  <div className="h-full rounded-full bg-untung transition-[width]" style={{ width: `${Math.min(100, Math.max(0, (untungHari / targetUntung) * 100))}%` }} />
                </div>
                <p className="mt-1 text-xs font-bold">{untungHari >= targetUntung ? "Tercapai!" : `Kurang ${rupiah(targetUntung - untungHari)}`}</p>
              </Link>
            ) : (
              <Link href="/jualan/target" className="-mr-2 flex min-h-11 items-center rounded-full px-2 text-right text-sm font-bold text-brand-700 active:bg-brand-50">Pasang target harian</Link>
            )}
          </section>

          <p className="mt-4 text-sm text-tinta/70">Ketuk menu yang dibeli pelanggan, lalu tekan Selesai.</p>
          <ul className="mt-2 grid grid-cols-2 gap-2.5 min-[480px]:grid-cols-3 lg:grid-cols-4">
            {menu.map((m) => {
              const n = keranjang[m.id] ?? 0;
              return (
                <li key={m.id} className="relative">
                  <button type="button" onClick={() => tambahKeranjang(m.id, 1)} aria-label={`Tambah ${m.nama}, ${rupiah(m.harga)}${n ? `, sudah ${n}` : ""}`} className={`kartu flex w-full flex-col items-start gap-2 p-3 text-left transition active:scale-[.97] ${n ? "ring-2 ring-brand-600" : ""}`}>
                    <FotoMenu m={m} />
                    <span className="line-clamp-2 min-h-10 text-sm font-bold leading-tight">{m.nama}</span>
                    <span className="text-sm font-extrabold text-brand-700">{rupiah(m.harga)}</span>
                    <span className="text-[11px] text-tinta/65">Hari ini: {q(m.id)}</span>
                  </button>
                  {n > 0 && (
                    <span className="absolute top-2 right-2 flex items-center gap-1">
                      <button type="button" aria-label={`Kurangi ${m.nama}`} onClick={() => tambahKeranjang(m.id, -1)} className="grid size-9 place-items-center rounded-full bg-white text-tinta shadow-lembut active:scale-90"><Minus size={14} /></button>
                      <span aria-hidden className="grid size-9 place-items-center rounded-full bg-brand-600 text-sm font-extrabold text-white">{n}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>

          <section aria-label="Transaksi" className="sticky bottom-[92px] mt-4 rounded-2xl bg-brand-900 p-4 text-white shadow-lg lg:bottom-4">
            {isiKeranjang.length === 0 ? (
              <p className="text-center text-sm text-white/75">{status || "Belum ada menu di transaksi ini"}</p>
            ) : (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-white/70">{isiKeranjang.reduce((a, [, n]) => a + n, 0)} item</span>
                  <span className="text-2xl font-extrabold">{rupiah(totalKeranjang)}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Uang diterima">
                  {tombolUang.map((u) => (
                    <button key={u} type="button" aria-pressed={diterima === u} onClick={() => setDiterima(u)} className={`min-h-10 rounded-full px-3 text-xs font-bold ${diterima === u ? "bg-white text-tinta" : "bg-white/10 text-white"}`}>{u === totalKeranjang ? "Uang pas" : rupiah(u)}</button>
                  ))}
                </div>
                {diterima > 0 && <p className="mt-2 text-sm">Kembalian: <b className={kembalian < 0 ? "text-[#FFB3B5]" : "text-kunyit-400"}>{kembalian < 0 ? `kurang ${rupiah(-kembalian)}` : rupiah(kembalian)}</b></p>}
                <div className="mt-3 grid grid-cols-[auto_1fr] gap-2">
                  <button type="button" aria-label="Batalkan transaksi" onClick={() => { setKeranjang({}); setDiterima(0); }} className="grid size-12 place-items-center rounded-full bg-white/10"><X size={20} /></button>
                  <button type="button" className="tombol" onClick={selesaiTransaksi}><Check size={18} />Selesai</button>
                </div>
              </>
            )}
          </section>
        </>
      ) : (
        <>
      <section className="kartu p-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm font-bold">7 hari terakhir</p>
            <p className="text-xs text-tinta/70">Untung bersih {rupiah(totalU7)}</p>
          </div>
          <div className="flex gap-3 text-[11px] text-tinta/70">
            <span className="flex items-center gap-1"><i className="size-2.5 rounded-sm bg-brand-200" />Uang masuk</span>
            <span className="flex items-center gap-1"><i className="size-2.5 rounded-sm bg-untung" />Untung</span>
          </div>
        </div>
        <div className="mt-3 flex h-32 items-end gap-2">
          {hari.map((h) => (
            <button key={h.k} onClick={() => setTgl(h.k)} aria-label={`Pilih ${h.label}, uang masuk ${rupiah(h.o)}`} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${h.k}: ${rupiah(h.o)}`}>
              <div className="relative w-full flex-1">
                <div className={`absolute inset-x-0 bottom-0 rounded-t-md transition-colors ${h.k === tgl ? "bg-brand-500/45" : "bg-brand-200"}`} style={{ height: `${(h.o / maks) * 100}%` }} />
                <div className="absolute inset-x-1 bottom-0 rounded-t-md bg-untung" style={{ height: `${(Math.max(0, h.u) / maks) * 100}%` }} />
              </div>
              <span className={`text-[11px] ${h.k === tgl ? "font-bold text-brand-600" : "text-tinta/65"}`}>{h.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="judul-tgl" className="mt-5">
        <div className="flex items-center justify-between">
          <h2 id="judul-tgl" className="text-base font-extrabold">Catat untuk</h2>
          <label className="relative flex min-h-10 items-center gap-1.5 rounded-full px-1 text-xs font-bold text-brand-700">
            <CalendarDays size={16} aria-hidden />
            {new Date(tgl + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
            <input aria-label="Pilih tanggal lain" type="date" className="absolute inset-0 w-full opacity-0" value={tgl} max={tglLokal()} onChange={(e) => e.target.value && setTgl(e.target.value)} />
          </label>
        </div>
        <div className="gulir-x -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
          {[...hari].reverse().map((h, i) => {
            const aktif = h.k === tgl;
            return (
              <button key={h.k} type="button" aria-pressed={aktif} onClick={() => setTgl(h.k)} className={`flex min-h-[60px] w-[58px] shrink-0 flex-col items-center justify-center rounded-2xl text-xs font-bold transition active:scale-95 ${aktif ? "bg-brand-600 text-white shadow-[0_4px_12px_rgb(201_74_10/.3)]" : "bg-white shadow-lembut"}`}>
                <span className={aktif ? "text-white/85" : "text-tinta/65"}>{i === 0 ? "Hari ini" : h.label}</span>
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
                <p className="text-xs text-tinta/70">{rupiah(m.harga)} · untung {rupiah(m.harga - m.modal)}{tertunda?.tambah[m.id] ? ` · +${tertunda.tambah[m.id]} di HP` : ""}</p>
              </div>
              <div className="flex items-center gap-1">
                <button aria-label={`Kurangi ${m.nama}`} disabled={!siapSimpan} className="grid size-11 place-items-center rounded-full bg-kertas text-tinta transition active:scale-90 disabled:opacity-40" onClick={() => ubahQty(m.id, (qty[m.id] ?? 0) - 1)}><Minus size={16} /></button>
                <NumInput label={`Jumlah ${m.nama} terjual`} desimal={false} onFocus={(e) => e.currentTarget.select()} className="h-11 w-14 rounded-2xl border border-garis bg-white text-center text-base font-extrabold outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" placeholder="0" value={qty[m.id] ?? 0} disabled={!siapSimpan} onChange={(n) => ubahQty(m.id, n)} />
                <button aria-label={`Tambah ${m.nama}`} disabled={!siapSimpan} className="grid size-11 place-items-center rounded-full bg-brand-600 text-white shadow-[0_4px_12px_rgb(201_74_10/.3)] transition active:scale-90 disabled:opacity-40" onClick={() => ubahQty(m.id, (qty[m.id] ?? 0) + 1)}><Plus size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
        <section className="sticky bottom-[92px] mt-4 rounded-2xl bg-brand-900 p-4 text-white shadow-lg lg:bottom-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><p className="text-[11px] text-white/60">Uang masuk</p><p className="font-extrabold">{rupiah(omzet)}</p></div>
            <div><p className="text-[11px] text-white/60">Modal</p><p className="font-extrabold">{rupiah(modal)}</p></div>
            <div><p className="text-[11px] text-white/60">Untung</p><p className="font-extrabold text-kunyit-400">{rupiah(omzet - modal)}</p></div>
          </div>
          <button className="tombol mt-3 w-full" onClick={simpan}><Save size={18} />{status || (siapSimpan ? "Simpan catatan" : "Memuat catatan...")}</button>
        </section>
        </>
      )}
    </main>
  );
}
