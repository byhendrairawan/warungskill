"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { GagalMuat, Memuat, PerluMasuk } from "@/components/ui";
import { KartuStat, Kosong, Tombol } from "@/components/dasar";
import { ambilSemua } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { rupiah, angka, untungAtauRugi } from "@/lib/hitung";
import { tglLokal, type Penjualan } from "@/lib/menu";
import { bandingBulanLalu, csvLaporan, geserBulan, labelBulan, laporan, perHari, rentangBulan, type Pengeluaran } from "@/lib/keuangan";
import { Istilah } from "@/components/Istilah";
import { GrafikHarian } from "@/components/GrafikHarian";
import { ingat, simpanIngatan } from "@/lib/ingat";
import { laporGalat } from "@/lib/lapor";
import { LABEL_METODE, ringkasMetode, type Metode, type Transaksi } from "@/lib/transaksi";
import { ChevronLeft, ChevronRight, Download, Landmark, Share2, TrendingUp, TrendingDown } from "lucide-react";
import { IkonAndalan, IkonLaporan } from "@/components/ikon";

type Isi = { jual: Penjualan[]; keluar: Pengeluaran[]; keluarSiap: boolean };
type Tambahan = { bulan: string; lalu: Pick<Penjualan, "tanggal" | "jumlah" | "harga" | "modal">[]; trx: Pick<Transaksi, "metode" | "total" | "dibatalkan">[] };

export default function HalamanLaporan() {
  const { user, siap, profil } = useAuth();
  const [bulan, setBulan] = useState(tglLokal().slice(0, 7));
  const [data, setData] = useState<Isi | null>(() => ingat<Isi>(user?.id, `laporan:${tglLokal().slice(0, 7)}`));
  const [tambahan, setTambahan] = useState<Tambahan | null>(null);
  const uid = user?.id;
  const diminta = useRef("");

  const [galat, setGalat] = useState("");
  const [semuaMenu, setSemuaMenu] = useState(false);

  const muat = useCallback(async () => {
    diminta.current = bulan;
    const kunci = `laporan:${bulan}`;
    setData(ingat<Isi>(uid, kunci));
    setGalat("");
    const { awal, akhir } = rentangBulan(bulan);
    try {
      const [jual, k] = await Promise.all([
        ambilSemua<Penjualan>((sb) => sb.from("penjualan").select("*").gte("tanggal", awal).lte("tanggal", akhir).order("tanggal").order("id")),
        // Tabel pengeluaran bisa belum dibuat: laporan tetap jalan tanpa pengeluaran
        ambilSemua<Pengeluaran>((sb) => sb.from("pengeluaran").select("id,tanggal,kategori,keterangan,jumlah").gte("tanggal", awal).lte("tanggal", akhir).order("tanggal").order("id"))
          .then((keluar) => ({ keluar, siap: true }))
          .catch((e) => {
            if (tabelBelumAda(e)) return { keluar: [] as Pengeluaran[], siap: false };
            throw e;
          }),
      ]);
      const isi = { jual, keluar: k.keluar, keluarSiap: k.siap };
      simpanIngatan(uid, kunci, isi);
      if (diminta.current !== bulan) return; // sudah pindah ke bulan lain
      setData(isi);
    } catch (e) {
      // Jangan tampilkan laporan Rp0 seolah-olah benar
      if (diminta.current === bulan) setGalat(pesanGalat(e, "Gagal memuat laporan"));
      return;
    }
    // Pelengkap: pembanding bulan lalu & cara bayar. Bila gagal, laporan utama tetap tampil.
    const l = rentangBulan(geserBulan(bulan, -1));
    const [lalu, trx] = await Promise.all([
      ambilSemua<Tambahan["lalu"][number]>((sb) => sb.from("penjualan").select("tanggal,jumlah,harga,modal").gte("tanggal", l.awal).lte("tanggal", l.akhir).order("tanggal").order("id")).catch((e) => { laporGalat(e, "laporan:bulan-lalu"); return []; }),
      ambilSemua<Tambahan["trx"][number]>((sb) => sb.from("transaksi").select("metode,total,dibatalkan").gte("tanggal", awal).lte("tanggal", akhir).order("tanggal").order("id")).catch((e) => { if (!tabelBelumAda(e)) laporGalat(e, "laporan:cara-bayar"); return []; }),
    ]);
    if (diminta.current === bulan) setTambahan({ bulan, lalu, trx });
  }, [bulan, uid]);

  useEffect(() => {
    if (uid) muat();
  }, [uid, muat]);

  if (siap && !user) return <main><Header judul="Laporan" /><TabJualan /><PerluMasuk pesan="Masuk untuk melihat laporan untung rugi" ikon={IkonLaporan} manfaat={["Untung bersih tiap bulan", "Menu paling laku dan paling untung", "Unduh untuk Excel atau Google Sheets"]} /></main>;

  const bulanIni = tglLokal().slice(0, 7);
  const pemilih = (
    <div className="flex items-center justify-between">
      <button onClick={() => setBulan(geserBulan(bulan, -1))} aria-label="Bulan sebelumnya" className="grid size-11 place-items-center rounded-full active:bg-kertas"><ChevronLeft size={20} /></button>
      <h2 className="text-lg font-bold capitalize">{labelBulan(bulan)}</h2>
      <button onClick={() => setBulan(geserBulan(bulan, 1))} disabled={bulan >= bulanIni} aria-label="Bulan berikutnya" className="grid size-11 place-items-center rounded-full active:bg-kertas disabled:opacity-30"><ChevronRight size={20} /></button>
    </div>
  );
  if (galat) return <main><Header judul="Laporan" /><TabJualan />{pemilih}<div className="mt-3"><GagalMuat pesan={galat} onUlang={muat} /></div></main>;
  if (!data) return <main><Header judul="Laporan" /><TabJualan />{pemilih}<div className="mt-3"><Memuat /></div></main>;

  const r = laporan(data.jual, data.keluar);
  const adaKeluar = data.keluar.length > 0;
  const banding = tambahan?.bulan === bulan ? bandingBulanLalu(r.omzet, tambahan.lalu, bulan, tglLokal()) : null;
  const perMetode = tambahan?.bulan === bulan ? ringkasMetode(tambahan.trx) : null;
  const metodeAda = perMetode ? (Object.keys(perMetode) as Metode[]).filter((k) => perMetode[k].total > 0) : [];
  const maksKat = Math.max(1, ...r.perKategori.map((x) => x.jumlah));

  const unduh = () => {
    const blob = new Blob([csvLaporan(data.jual, data.keluar)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `laporan-warungskill-${bulan}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const teks = [
    `*Laporan ${profil?.nama_usaha || "usaha"} ${labelBulan(bulan)}*`,
    `Uang masuk: ${rupiah(r.omzet)} (${angka(r.terjual)} porsi, ${r.hariJualan} hari jualan)`,
    adaKeluar ? `Uang keluar: ${rupiah(r.totalKeluar)}` : "",
    adaKeluar ? `Untung bersih: ${rupiah(r.untungBersih)}` : `Perkiraan untung: ${rupiah(r.untungHpp)}`,
    r.perMenu[0] ? `Menu terlaris: ${r.perMenu[0].nama} (${angka(r.perMenu[0].qty)} porsi)` : "",
    "Dicatat dengan WarungSkill",
  ].filter(Boolean).join("\n");

  return (
    <main>
      <Header judul="Laporan" />
      <TabJualan />
      {pemilih}

      {data.jual.length === 0 && !adaKeluar ? (
        <div className="mt-4"><Kosong ikon={IkonLaporan} judul="Belum ada catatan di bulan ini" teks="Laporan terisi otomatis dari catatan jualan dan pengeluaran." aksi={<Tombol href="/jualan">Catat jualan hari ini</Tombol>} /></div>
      ) : (
        <>
          {/* Layar lebar: ringkasan di kiri, tabel menu di kanan */}
          <div className="lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-x-6">
          <div className="lg:col-start-1 lg:row-start-1">
          <section className="nota mt-3" aria-label="Ringkasan untung rugi">
            <div className="nota-baris pt-2"><span className="text-teks-2">Uang masuk</span><span className="font-semibold tabular-nums">{rupiah(r.omzet)}</span></div>
            {banding && (
              <p className={`-mt-1 mb-1 flex items-center gap-1 text-caption ${banding.persen > 0 ? "font-semibold text-sukses" : "text-teks-2"}`}>
                {banding.persen > 0 ? <TrendingUp size={14} aria-hidden /> : banding.persen < 0 ? <TrendingDown size={14} aria-hidden /> : null}
                {banding.persen === 0 ? "Sama dengan" : `${banding.persen > 0 ? "Naik" : "Turun"} ${angka(Math.abs(banding.persen))}% dari`} {banding.sampai ? `1–${banding.sampai} ` : ""}{labelBulan(geserBulan(bulan, -1))} ({rupiah(banding.dulu)})
              </p>
            )}
            {adaKeluar ? (
              <>
                <div className="nota-baris"><span className="text-teks-2">Uang keluar</span><span className="font-semibold tabular-nums">−{rupiah(r.totalKeluar)}</span></div>
                <div className="nota-garis" />
                <div className="nota-baris flex-wrap text-base"><span className="font-bold">Untung bersih</span><span className={`font-extrabold tabular-nums ${r.untungBersih >= 0 ? "text-sukses" : "text-bahaya"}`}>{rupiah(r.untungBersih)}</span></div>
                <p className="border-t border-dashed border-tinta/25 pt-2 pb-1 text-caption text-teks-2">Perkiraan dari HPP menu: {rupiah(r.untungHpp)}. Kalau untung bersih jauh lebih kecil, ada biaya yang belum masuk hitungan HPP atau bahan terbuang.</p>
              </>
            ) : (
              <>
                <div className="nota-baris"><span className="text-teks-2">Modal bahan (dari HPP)</span><span className="font-semibold tabular-nums">−{rupiah(r.modalHpp)}</span></div>
                <div className="nota-garis" />
                <div className="nota-baris flex-wrap text-base"><span className="font-bold">Perkiraan untung</span><span className={`font-extrabold tabular-nums ${r.untungHpp < 0 ? "text-bahaya" : "text-sukses"}`}>{rupiah(r.untungHpp)}</span></div>
                <p className="border-t border-dashed border-tinta/25 pt-2 pb-1 text-caption text-teks-2">
                  {data.keluarSiap ? <>Catat <Link href="/jualan/pengeluaran" className="font-semibold text-brand-700 underline">pengeluaran</Link> (bahan, gas, sewa) untuk melihat untung bersih yang sebenarnya.</> : "Hitungan dari HPP tiap menu, belum termasuk biaya lain."}
                </p>
              </>
            )}
          </section>

          <Istilah kata={["omzet", "untungBersih", "hpp"]} className="mt-1" />
          <div className="mt-1 grid grid-cols-3 gap-2">
            <KartuStat label="Porsi terjual" nilai={angka(r.terjual)} />
            <KartuStat label="Hari jualan" nilai={String(r.hariJualan)} />
            <KartuStat label="Rata-rata/hari" nilai={rupiah(r.rataHarian)} />
          </div>
          {r.omzet > 0 && <div className="mt-3"><GrafikHarian key={bulan} data={perHari(data.jual, bulan)} judul="Uang masuk per hari" /></div>}
          </div>

          {r.perMenu.length > 0 && (
            <section className="mt-6 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:mt-3">
              <h3 className="text-lg font-bold">Menu terlaris</h3>
              <table className="mt-2 hidden w-full table-fixed text-sm md:table">
                <thead>
                  <tr className="border-b border-garis text-left text-caption text-teks-2">
                    <th scope="col" className="w-6 py-2 font-semibold"><span className="sr-only">Peringkat</span></th>
                    <th scope="col" className="py-2 font-semibold">Menu</th>
                    <th scope="col" className="w-12 py-2 text-right font-semibold">Porsi</th>
                    <th scope="col" className="w-28 py-2 text-right font-semibold">Uang masuk</th>
                    <th scope="col" className="w-28 py-2 text-right font-semibold">Untung ±</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-garis">
                  {r.perMenu.slice(0, semuaMenu ? undefined : 10).map((m, i) => (
                    <tr key={m.nama}>
                      <td className="py-2.5 font-bold text-teks-3">{i + 1}</td>
                      <td className="truncate py-2.5 pr-2 font-semibold" title={m.nama}>{m.nama}</td>
                      <td className="py-2.5 text-right tabular-nums">{angka(m.qty)}</td>
                      <td className="py-2.5 text-right font-bold tabular-nums">{rupiah(m.omzet)}</td>
                      <td className={`py-2.5 text-right tabular-nums ${m.untung < 0 ? "text-bahaya" : "text-sukses"}`}>{rupiah(m.untung)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ol className="mt-1 divide-y divide-garis border-y border-garis md:hidden">
                {r.perMenu.slice(0, semuaMenu ? undefined : 5).map((m, i) => (
                  <li key={m.nama} className="flex items-center gap-3 py-2.5">
                    <span className="w-5 text-center text-sm font-bold text-teks-3">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-semibold leading-snug">{m.nama}</p>
                      <p className="text-caption text-teks-2">{angka(m.qty)} porsi · {untungAtauRugi(m.untung)}</p>
                    </div>
                    <p className="shrink-0 font-bold tabular-nums">{rupiah(m.omzet)}</p>
                  </li>
                ))}
              </ol>
              {!semuaMenu && r.perMenu.length > 5 && (
                <Tombol varian="hantu" ukuran="sm" penuh className={`mt-1 ${r.perMenu.length > 10 ? "" : "md:hidden"}`} onClick={() => setSemuaMenu(true)}>Tampilkan semua {angka(r.perMenu.length)} menu</Tombol>
              )}
              <Link href="/jualan/analisis" className="kartu kartu-tekan mt-3 flex items-center gap-3 px-4 py-3">
                <IkonAndalan size={22} className="shrink-0 text-brand-700" aria-hidden />
                <span className="flex-1 text-sm"><b className="block">Analisis menu: laris vs untung</b><span className="text-teks-2">Lihat menu andalan, yang perlu naik harga, dan saran tiap menu</span></span>
              </Link>
            </section>
          )}

          {perMetode && metodeAda.length > 0 && (
            <section className="mt-6 lg:col-start-1">
              <h3 className="text-lg font-bold">Cara bayar pembeli</h3>
              <ul className="mt-1 divide-y divide-garis border-y border-garis text-sm">
                {metodeAda.map((k) => (
                  <li key={k} className="flex justify-between gap-3 py-2.5"><span>{LABEL_METODE[k]} <span className="text-teks-2">· {angka(perMetode[k].kali)} transaksi</span></span><span className="font-semibold tabular-nums">{rupiah(perMetode[k].total)}</span></li>
                ))}
              </ul>
              <p className="mt-1.5 text-caption text-teks-2">Dari transaksi Kasir dan Pesanan. Rekap harian tidak mencatat cara bayar.</p>
            </section>
          )}

          {r.perKategori.length > 0 && (
            <section className="mt-6 lg:col-start-1">
              <h3 className="text-lg font-bold">Uang keluar untuk</h3>
              <ul className="mt-2 space-y-2.5">
                {r.perKategori.map((x) => (
                  <li key={x.k}>
                    <div className="flex justify-between text-sm"><span>{x.t}</span><span className="font-semibold tabular-nums">{rupiah(x.jumlah)}</span></div>
                    <div className="mt-1 h-2 rounded-full bg-kertas"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${(x.jumlah / maksKat) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="lg:col-start-1">
          <Link href="/jualan/laporan/kur" className="kartu kartu-tekan mt-6 flex items-center gap-3 px-4 py-3">
            <Landmark size={22} className="shrink-0 text-brand-700" aria-hidden />
            <span className="flex-1 text-sm"><b className="block">Laporan PDF untuk ajukan KUR</b><span className="text-teks-2">Laba rugi beberapa bulan + perkiraan plafon pinjaman</span></span>
          </Link>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <Tombol varian="kedua" ikon={Download} onClick={unduh}>Unduh CSV</Tombol>
            <a className="tombol-2" href={`https://wa.me/?text=${encodeURIComponent(teks)}`} target="_blank" rel="noreferrer"><Share2 size={18} />Bagikan</a>
          </div>
          </div>
          </div>
        </>
      )}
    </main>
  );
}
