"use client";
import { pesanGalat } from "@/lib/galat";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { FotoMenu, GagalMuat, Memuat, NumInput, PerluMasuk } from "@/components/ui";
import { ambil, ambilSemua, db } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import { AngkaMuat } from "@/components/AngkaMuat";
import { angka, rupiah } from "@/lib/hitung";
import { tglLokal, type Menu, type Penjualan } from "@/lib/menu";
import { Minus, Plus, Settings2, Save, CalendarDays, ListOrdered, CloudOff, Check, X, CheckCircle2, AlertTriangle, ChevronDown, ChevronRight, QrCode, MessageCircle, Search } from "lucide-react";
import { AksiJudul, Kosong, Kotak, Segmen, Tombol } from "@/components/dasar";
import { useKonfirmasi } from "@/components/Umpan";
import { HARI_KOSONG, bacaMenuCache, gabungHari, galatJaringan, idBaru, kirimHari, kirimTransaksi, menuBerubah, muatHari, porsiPerMenu, simpanMenuCache, tambahTertunda, tertundaUntuk, type CatatanHari, type CatatanTertunda } from "@/lib/antrean";
import { ingat, simpanIngatan } from "@/lib/ingat";
import { LABEL_METODE, METODE_KASIR, pilihanUang, teksStruk, totalTransaksi, type Metode, type Transaksi } from "@/lib/transaksi";
import { bacaTarget } from "@/lib/target";
import { RiwayatKasir } from "./RiwayatKasir";
import { LembarQris } from "./LembarQris";
import { LembarKasbon, type HasilKasbon } from "./LembarKasbon";
import { IkonBukuKasbon, IkonKasir, IkonPapanMenu, IkonStruk } from "@/components/ikon";
import { UbinMenu } from "./UbinMenu";

const SS_KERANJANG = "ws_keranjang_kasir";

export default function CatatJualan() {
  const { user, siap, profil } = useAuth();
  const [menu, setMenu] = useState<Menu[] | null>(() => ingat<Menu[]>(user?.id, "menu"));
  const [tgl, setTgl] = useState(tglLokal());
  const [qty, setQtyRaw] = useState<Record<string, number>>({});
  const [riwayat, setRiwayat] = useState<Penjualan[]>(() => ingat<Penjualan[]>(user?.id, "jualan-7-hari") ?? []);
  // Catatan tanggal terpilih seperti di server; qty di atas adalah angka yang sedang diketik di rekap
  const [hariServer, setHariServer] = useState<CatatanHari>(HARI_KOSONG);
  // Kabar terakhir (tersimpan / galat / offline) tampil di bar bawah, tidak lagi menggantikan label tombol
  const [status, setStatusRaw] = useState<{ teks: string; jenis: "sukses" | "galat" | "info" } | null>(null);
  const setStatus = (teks: string, jenis: "sukses" | "galat" | "info" = "info") => setStatusRaw(teks ? { teks, jenis } : null);
  // Rekap: angka sudah diubah tapi belum disimpan? Untuk tanda di layar & mencegah perubahan hilang diam-diam
  const [kotor, setKotor] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const setQty = (q: Record<string, number>) => { setQtyRaw(q); setStatusRaw(null); setKotor(true); };
  const konfirmasi = useKonfirmasi();
  const terkini = useRef({ kotor, server: hariServer });
  useEffect(() => {
    terkini.current = { kotor, server: hariServer };
  }, [kotor, hariServer]);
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
  const [metode, setMetode] = useState<Metode>("tunai");
  const [tertunda, setTertunda] = useState<CatatanTertunda[]>([]);
  const [terbang, setTerbang] = useState<CatatanTertunda[]>([]); // sedang dikirim ke server
  const jumlahTerbang = useRef(0);
  // null = belum tahu / tabel riwayat belum dipasang di database: pintu ke riwayat disembunyikan
  const [trx, setTrx] = useState<Transaksi[] | null>(null);
  const [lembar, setLembar] = useState<"" | "riwayat" | "qris" | "kasbon">("");
  const [terakhir, setTerakhir] = useState<CatatanTertunda | null>(null);
  const [cari, setCari] = useState("");
  const [rinci, setRinci] = useState(false); // HP: pilihan bayar dibuka seperlunya supaya menu tidak tertutup panel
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
  // Transaksi yang belum selesai tidak hilang saat pindah halaman (mis. mengecek pesanan sebentar)
  const uid = user?.id;
  useEffect(() => {
    if (!uid) return;
    try {
      const v = JSON.parse(sessionStorage.getItem(SS_KERANJANG) ?? "null");
      if (v?.uid === uid && v.isi) setKeranjang((k) => (Object.keys(k).length ? k : v.isi));
    } catch {}
  }, [uid]);
  const ubahKeranjang = (f: (k: Record<string, number>) => Record<string, number>) =>
    setKeranjang((k) => {
      const b = f(k);
      try {
        sessionStorage.setItem(SS_KERANJANG, JSON.stringify({ uid, isi: b }));
      } catch {}
      return b;
    });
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
    if (!uid) return;
    setGalat("");
    // Menu terakhir yang tersimpan di HP tampil dulu, jadi kasir bisa langsung dipakai
    const simpanan = bacaMenuCache(uid);
    if (simpanan?.length) setMenu((m) => m ?? simpanan);
    const awal = new Date();
    awal.setDate(awal.getDate() - 6);
    try {
      const m = ((await ambil((sb) => sb.from("menu").select("*").order("urutan").order("created_at"))) as Menu[]) ?? [];
      setMenu(m);
      simpanMenuCache(m, uid);
      simpanIngatan(uid, "menu", m);
      setDariCache(false);
    } catch (e) {
      // Offline: pakai daftar menu terakhir yang tersimpan di HP supaya kasir tetap bisa dipakai
      const c = galatJaringan(e) ? simpanan : null;
      if (c) {
        setMenu(c);
        setDariCache(true);
        return;
      }
      return setGalat(pesanGalat(e, "Gagal memuat menu"));
    }
    // Grafik 7 hari hanya pelengkap: bila gagal, catat jualan tetap bisa dipakai
    ambilSemua<Penjualan>((sb) => sb.from("penjualan").select("*").gte("tanggal", tglLokal(awal)).order("tanggal").order("id"))
      .then((p) => {
        setRiwayat(p);
        simpanIngatan(uid, "jualan-7-hari", p);
      })
      .catch((e) => laporGalat(e, "jualan:riwayat-7-hari"));
  }, [uid]);

  // Riwayat transaksi hari ini (tabel transaksi, supabase/migrasi-transaksi.sql)
  const muatTrx = useCallback(() => {
    ambilSemua<Transaksi>((sb) => sb.from("transaksi").select("id,tanggal,waktu,items,total,metode,diterima,dibatalkan").eq("tanggal", tglLokal()).order("waktu", { ascending: false }).order("id"))
      .then((d) => setTrx(d.map((t) => ({ ...t, total: Number(t.total), diterima: t.diterima == null ? null : Number(t.diterima), items: Array.isArray(t.items) ? t.items : [] }))))
      .catch((e) => {
        if (!tabelBelumAda(e) && !galatJaringan(e)) laporGalat(e, "jualan:riwayat-transaksi");
      });
  }, []);

  useEffect(() => {
    if (uid) muat();
  }, [uid, muat]);
  useEffect(() => {
    if (uid) muatTrx();
  }, [uid, muatTrx, ulang]);

  useEffect(() => {
    if (!user) return;
    let batal = false; // abaikan jawaban lama bila tanggal sudah diganti lagi
    // Kabar "Tersimpan" tetap tampil saat memuat ulang tanggal yang sama; dihapus bila tanggal berganti
    if (tglTerakhir.current !== tgl) {
      setStatusRaw(null);
      setHariServer(HARI_KOSONG);
      setQtyRaw({});
      setKotor(false);
    }
    tglTerakhir.current = tgl;
    setTglSiap(null);
    setTertunda(tertundaUntuk(tgl, user.id));
    db()
      .then((sb) => muatHari(sb, tgl))
      .then((h) => {
        if (batal) return;
        // Rekap yang sedang diketik tidak hilang saat catatan dimuat ulang (mis. transaksi offline baru terkirim):
        // selisih yang sudah diketik dipasang di atas angka terbaru.
        const { kotor: sedangDiketik, server } = terkini.current;
        setHariServer(h);
        setQtyRaw((k) => (sedangDiketik ? Object.fromEntries([...new Set([...Object.keys(k), ...Object.keys(h.qty)])].map((id) => [id, Math.max(0, (h.qty[id] ?? 0) + (k[id] ?? 0) - (server.qty[id] ?? 0))])) : h.qty));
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

  if (siap && !user) return <main><Header judul="Catat Jualan" /><PerluMasuk pesan="Masuk untuk mencatat jualan harian" ikon={IkonKasir} manfaat={["Untung harian dihitung otomatis", "Lihat menu paling laku", "Catat dalam beberapa ketukan, cocok di dapur"]} /></main>;
  if (galat) return <main><Header judul="Catat Jualan" /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!menu) return <main><Header judul="Catat Jualan" /><Memuat /></main>;

  const menungguKirim = [...tertunda, ...terbang.filter((t) => t.tanggal === tgl)];
  const porsiMenunggu = porsiPerMenu(menungguKirim);
  // Kasir hanya menghitung yang benar-benar tercatat; angka rekap yang belum disimpan bukan penjualan
  const q = (id: string) => (hariServer.qty[id] ?? 0) + (porsiMenunggu[id] ?? 0);
  // Yang sudah tercatat dihitung dengan harga saat terjual; hanya selisih yang memakai harga sekarang
  const total = gabungHari(gabungHari(hariServer, menungguKirim.flatMap((t) => t.items)), mode === "kasir" ? [] : menu.map((m) => ({ menu_id: m.id, jumlah: (qty[m.id] ?? 0) - (hariServer.qty[m.id] ?? 0), harga: Number(m.harga), modal: Number(m.modal) })));
  const { omzet, modal } = total;

  const siapSimpan = tglSiap === tgl;
  const simpan = async () => {
    if (!siapSimpan) return setUlang((n) => n + 1); // muat ulang catatan tanggal ini dulu
    setMenyimpan(true);
    setStatusRaw(null);
    try {
      const berubah = menuBerubah(menu, qty, hariServer.qty);
      if (berubah.length) await kirimHari(await db(), tgl, qty, berubah);
      terkini.current = { ...terkini.current, kotor: false };
      setKotor(false);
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
  const isiKeranjang = menu.filter((m) => (keranjang[m.id] ?? 0) > 0).map((m) => ({ menu_id: m.id, nama: m.nama, jumlah: keranjang[m.id], harga: Number(m.harga), modal: Number(m.modal) }));
  const totalKeranjang = totalTransaksi(isiKeranjang);
  const kosongkan = () => { ubahKeranjang(() => ({})); setDiterima(0); setMetode("tunai"); setRinci(false); };
  const selesaiTransaksi = async () => {
    if (!isiKeranjang.length) return;
    const hariIni = tglLokal();
    const x: CatatanTertunda = { id: idBaru(), tanggal: hariIni, waktu: new Date().toISOString(), items: isiKeranjang, metode, diterima: metode === "tunai" && diterima >= totalKeranjang ? diterima : null, uid };
    const isiLama = keranjang;
    const simpanOffline = (pesan: string) => {
      if (!tambahTertunda(x)) {
        // Penyimpanan HP penuh/diblokir: jangan bilang tersimpan. Kembalikan isi transaksi supaya bisa diulang.
        ubahKeranjang((k) => (Object.values(k).some((n) => n > 0) ? k : isiLama));
        setTerakhir(null);
        return setStatus("Belum tersimpan: penyimpanan HP penuh. Coba lagi saat ada sinyal.", "galat");
      }
      setTertunda(tertundaUntuk(hariIni, uid));
      setStatus(pesan, "info");
      if (navigator.onLine) window.dispatchEvent(new Event("ws:sinkron-jualan")); // coba kirim sekarang juga
    };
    kosongkan();
    setLembar("");
    setTerakhir(x);
    if (dariCache) return simpanOffline("Tersimpan di HP. Dikirim otomatis begitu internet tersambung.");
    // Angka di layar langsung bertambah lewat `terbang`, lalu dipindah ke catatan hari setelah server menjawab.
    setTerbang((t) => [...t, x]);
    jumlahTerbang.current++;
    setStatus("Menyimpan...");
    try {
      await kirimTransaksi(await db(), x);
      if (tglTerakhir.current === hariIni) {
        setHariServer((h) => gabungHari(h, x.items));
        setQtyRaw((k) => gabungHari({ ...HARI_KOSONG, qty: k }, x.items).qty);
      }
      setStatus(`Transaksi ${rupiah(totalTransaksi(x.items))} tercatat`, "sukses");
      // Setelah antrean ketukan habis, samakan dengan server (termasuk catatan dari HP lain)
      if (jumlahTerbang.current === 1) setUlang((n) => n + 1);
    } catch (e) {
      if (galatJaringan(e)) simpanOffline("Sinyal putus. Transaksi disimpan di HP & dikirim otomatis nanti.");
      else {
        ubahKeranjang((k) => (Object.values(k).some((n) => n > 0) ? k : isiLama));
        setTerakhir(null);
        setStatus(pesanGalat(e), "galat");
      }
    } finally {
      jumlahTerbang.current--;
      setTerbang((t) => t.filter((y) => y.id !== x.id));
    }
  };
  // Kasbon sudah tersimpan di server saat lembarnya menutup, jadi di sini tinggal menyamakan angka di layar
  const selesaiKasbon = (h: HasilKasbon) => {
    setLembar("");
    kosongkan();
    setTerakhir({ id: h.id, tanggal: h.tanggal, waktu: h.waktu, items: h.items, metode: "pesanan", diterima: null, uid });
    // Yang masih menunggu sinyal dihitung lewat antrean, jangan dua kali
    if (!h.antre && tglTerakhir.current === h.tanggal) {
      setHariServer((x) => gabungHari(x, h.items));
      setQtyRaw((k) => gabungHari({ ...HARI_KOSONG, qty: k }, h.items).qty);
    }
    setStatus(`Kasbon ${h.nama} ${rupiah(h.sisa)} tercatat${h.antre ? ". Jualannya dikirim otomatis begitu sinyal kembali" : ""}`, h.antre ? "info" : "sukses");
    setUlang((n) => n + 1);
  };
  const tambahKeranjang = (id: string, n: number) => {
    setStatusRaw(null);
    setTerakhir(null);
    setDiterima((d) => (d === totalKeranjang ? 0 : d)); // "Uang pas" untuk total lama tidak berlaku lagi
    ubahKeranjang((k) => ({ ...k, [id]: Math.max(0, (k[id] ?? 0) + n) }));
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
  const jumlahTertunda = tertunda.reduce((s, t) => s + t.items.reduce((a, i) => a + i.jumlah, 0), 0);
  const kembalianTerakhir = terakhir?.diterima ? terakhir.diterima - totalTransaksi(terakhir.items) : 0;
  const menuTampil = cari.trim() ? menu.filter((m) => m.nama.toLowerCase().includes(cari.trim().toLowerCase())) : menu;
  const tombolUang = pilihanUang(totalKeranjang);

  const porsiHari = total.porsi;
  const jumlahTrx = (trx ?? []).filter((t) => !t.dibatalkan).length + menungguKirim.filter((t) => !trx?.some((y) => y.id === t.id)).length;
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
        <Segmen label="Cara mencatat" pilihan={[{ k: "kasir", t: "Kasir cepat", ikon: IkonKasir }, { k: "rekap", t: "Rekap harian", ikon: ListOrdered }]} nilai={mode} ubah={gantiMode} />
      </div>

      {menu.length === 0 ? (
        <Kosong ikon={IkonPapanMenu} judul="Belum ada menu jualan" teks={<>Tambahkan menu dan harganya dulu, atau buka resep lalu tekan &quot;Jadikan menu jualan&quot;.</>} aksi={<Tombol href="/jualan/menu" ikon={Plus}>Tambah menu</Tombol>} />
      ) : mode === "kasir" ? (
        <>
          <section aria-label="Ringkasan hari ini" className="kartu">
            <div className="flex flex-wrap items-start justify-between gap-x-3 p-4">
            <div className="min-w-36 flex-1">
              <p className="text-sm text-teks-2">Untung hari ini</p>
              <p className={`text-angka font-extrabold ${untungHari < 0 ? "text-bahaya" : "text-untung"}`}><AngkaMuat teks={rupiah(untungHari)} maks={1.5} /></p>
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
            </div>
            <p className="-mt-3 px-4 pb-3.5 text-sm text-teks-2">Uang masuk {rupiah(omzet)} · {angka(porsiHari)} porsi</p>
            {trx && (
              <button type="button" onClick={() => setLembar("riwayat")} className="flex min-h-12 w-full items-center gap-2 border-t border-garis px-4 text-left text-sm font-bold active:bg-kertas">
                <IkonStruk size={18} aria-hidden className="shrink-0 text-brand-700" />
                <span className="flex-1">{jumlahTrx > 0 ? `${angka(jumlahTrx)} transaksi hari ini` : "Riwayat transaksi"}</span>
                <span className="font-semibold text-teks-2">Tutup kasir</span>
                <ChevronRight size={16} aria-hidden className="shrink-0 text-teks-3" />
              </button>
            )}
          </section>

          {/* Layar lebar: menu di kiri, panel transaksi menempel di kanan */}
          <div className="dua-kolom lg:mt-5">
          <div>
          <div className="mt-5 flex items-baseline justify-between gap-2 lg:mt-0">
            <h2 className="text-base font-extrabold">Pilih menu</h2>
            <p className="text-caption text-teks-3">Ketuk menu yang dibeli, lalu Selesai</p>
          </div>
          {menu.length > 12 && (
            <label className="relative mt-2 block">
              <span className="sr-only">Cari menu</span>
              <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-teks-3" />
              <input type="search" enterKeyHint="search" className="input rounded-full pl-10" placeholder="Cari menu" value={cari} onChange={(e) => setCari(e.target.value)} />
            </label>
          )}
          {menuTampil.length === 0 && <p className="mt-4 text-center text-sm text-teks-2">Tidak ada menu bernama &quot;{cari}&quot;.</p>}
          <ul className="mt-2 grid grid-cols-2 gap-2.5 min-[480px]:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 min-[125rem]:grid-cols-6">
            {menuTampil.map((m) => (
              <UbinMenu key={m.id} m={m} n={keranjang[m.id] ?? 0} terjual={q(m.id)} ubah={(d) => tambahKeranjang(m.id, d)} />
            ))}
          </ul>
          </div>

          <section aria-label="Transaksi" className="sticky bottom-[92px] z-10 mt-4 rounded-3xl bg-brand-900 p-4 text-white shadow-angkat lg:top-20 lg:bottom-auto lg:mt-0">
            <h2 className="mb-2 hidden text-base font-extrabold lg:block">Transaksi</h2>
            {isiKeranjang.length === 0 ? (
              <>
                <p role="status" className="flex items-center justify-center gap-2 text-center text-sm text-white/80 lg:justify-start lg:text-left">{pesanStatus || "Belum ada menu di transaksi ini"}</p>
                {terakhir && status?.jenis !== "galat" && (
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="min-w-0 text-sm text-white/75">{kembalianTerakhir > 0 ? <>Kembalian <b className="text-base text-kunyit-400">{rupiah(kembalianTerakhir)}</b></> : `${LABEL_METODE[terakhir.metode]} ${rupiah(totalTransaksi(terakhir.items))}`}</p>
                    <a href={`https://wa.me/?text=${encodeURIComponent(teksStruk({ ...terakhir, total: totalTransaksi(terakhir.items) }, profil?.nama_usaha ?? ""))}`} target="_blank" rel="noreferrer" className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-bold active:bg-white/20"><MessageCircle size={16} aria-hidden />Kirim struk</a>
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Layar lebar: rincian per menu */}
                <ul className="mb-3 hidden divide-y divide-white/10 text-sm lg:block">
                  {isiKeranjang.map((i) => <li key={i.menu_id} className="flex justify-between gap-2 py-1.5"><span className="min-w-0 truncate">{i.jumlah}× {i.nama}</span><span className="shrink-0 tabular-nums">{rupiah(i.jumlah * i.harga)}</span></li>)}
                </ul>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate text-sm text-white/75 lg:hidden">{isiKeranjang.map((i) => `${i.jumlah}× ${i.nama}`).join(", ")}</span>
                  <span className="hidden text-sm text-white/75 lg:inline">Total</span>
                  <span className="shrink-0 text-2xl font-extrabold">{rupiah(totalKeranjang)}</span>
                </div>
                <div id="pilihan-bayar" className={rinci ? "" : "max-lg:hidden"}>
                <div className="mt-3 grid grid-cols-3 gap-1 rounded-full bg-white/10 p-1" role="group" aria-label="Cara bayar">
                  {METODE_KASIR.map((k) => (
                    <button key={k} type="button" aria-pressed={metode === k} onClick={() => setMetode(k)} className={`min-h-11 rounded-full text-sm font-bold transition-colors ${metode === k ? "bg-white text-tinta" : "text-white active:bg-white/10"}`}>{LABEL_METODE[k]}</button>
                  ))}
                </div>
                {metode === "qris" && (
                  <button type="button" onClick={() => setLembar("qris")} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-white/10 text-sm font-bold active:bg-white/20"><QrCode size={18} aria-hidden />Tampilkan kode QRIS</button>
                )}
                {metode === "tunai" && <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Uang diterima">
                  {tombolUang.map((u) => (
                    <button key={u} type="button" aria-pressed={diterima === u} onClick={() => setDiterima(u)} className={`min-h-11 rounded-full px-3.5 text-sm font-bold transition ${diterima === u ? "bg-white text-tinta" : "bg-white/10 text-white active:bg-white/20"}`}>{u === totalKeranjang ? "Uang pas" : rupiah(u)}</button>
                  ))}
                  <label className="flex min-h-11 min-w-36 flex-1 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-bold ring-white focus-within:ring-2">
                    <span aria-hidden className="text-white/75">Rp</span>
                    <NumInput label="Uang diterima lainnya" desimal={false} enterKeyHint="done" className="w-full min-w-0 bg-transparent text-white outline-none placeholder:font-semibold placeholder:text-white/70" placeholder="Jumlah lain" value={tombolUang.includes(diterima) ? 0 : diterima} onChange={setDiterima} />
                  </label>
                </div>}
                <button type="button" onClick={() => (dariCache || !navigator.onLine ? setStatus("Kasbon butuh internet, supaya utangnya tidak hilang.", "galat") : setLembar("kasbon"))} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-bold ring-1 ring-white/25 active:bg-white/10"><IkonBukuKasbon size={20} aria-hidden />Bayar nanti (kasbon)</button>
                {metode === "tunai" && diterima > 0 && <p className="mt-2 text-sm">Kembalian: <b className={kembalian < 0 ? "text-[#FFB3B5]" : "text-kunyit-400"}>{kembalian < 0 ? `kurang ${rupiah(-kembalian)}` : rupiah(kembalian)}</b></p>}
                </div>
                <div className="mt-3 flex gap-2">
                  <button type="button" aria-label="Batalkan transaksi" onClick={kosongkan} className="grid size-12 shrink-0 place-items-center rounded-full bg-white/10 active:bg-white/20"><X size={20} /></button>
                  <button type="button" aria-expanded={rinci} aria-controls="pilihan-bayar" aria-label={`Cara bayar: ${LABEL_METODE[metode]}`} onClick={() => setRinci(!rinci)} className="flex min-h-12 shrink-0 items-center gap-1 rounded-full bg-white/10 px-4 text-sm font-bold active:bg-white/20 lg:hidden">{LABEL_METODE[metode]}<ChevronDown size={16} aria-hidden className={`transition ${rinci ? "" : "rotate-180"}`} /></button>
                  <Tombol ikon={Check} onClick={selesaiTransaksi} className="min-w-0 flex-1">Selesai</Tombol>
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
                <p className="text-caption text-teks-2">{totalU7 < 0 ? "Rugi" : "Untung"} {rupiah(Math.abs(totalU7))}</p>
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

          {menu.length > 12 && (
            <label className="relative mt-4 block">
              <span className="sr-only">Cari menu</span>
              <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-teks-3" />
              <input type="search" enterKeyHint="search" className="input rounded-full pl-10" placeholder="Cari menu" value={cari} onChange={(e) => setCari(e.target.value)} />
            </label>
          )}
          {menuTampil.length === 0 && <p className="mt-4 text-center text-sm text-teks-2">Tidak ada menu bernama &quot;{cari}&quot;.</p>}
          <ul className="mt-4 grid grid-cols-1 gap-2 lg:grid-cols-2 lg:gap-3 2xl:grid-cols-3">
            {menuTampil.map((m) => (
              <li key={m.id} className="kartu flex items-center gap-3 p-3">
                <FotoMenu m={m} />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-semibold leading-snug">{m.nama}</p>
                  <p className="text-caption text-teks-2">{rupiah(m.harga)} · {m.harga < m.modal ? `rugi ${rupiah(m.modal - m.harga)}` : `untung ${rupiah(m.harga - m.modal)}`}{porsiMenunggu[m.id] ? ` · +${porsiMenunggu[m.id]} di HP` : ""}</p>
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
      <RiwayatKasir buka={lembar === "riwayat"} tutup={() => setLembar("")} daftar={trx ?? []} tertunda={menungguKirim} usaha={profil?.nama_usaha ?? ""} uid={uid} berubah={() => { setUlang((n) => n + 1); muat(); }} />
      <LembarQris buka={lembar === "qris"} tutup={() => setLembar("")} total={totalKeranjang} uid={uid} lunas={selesaiTransaksi} />
      <LembarKasbon uid={uid} buka={lembar === "kasbon"} tutup={() => setLembar("")} items={isiKeranjang} selesai={selesaiKasbon} />
    </main>
  );
}
