"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { GagalMuat, Memuat, PerluMasuk, Stat } from "@/components/ui";
import { Kosong, Tombol } from "@/components/dasar";
import { ambilSemua } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { rupiah, angka, untungAtauRugi } from "@/lib/hitung";
import { tglLokal, type Penjualan } from "@/lib/menu";
import { csvLaporan, geserBulan, labelBulan, laporan, rentangBulan, type Pengeluaran } from "@/lib/keuangan";
import { BarChart3, ChevronLeft, ChevronRight, Download, Landmark, Share2, ChartScatter } from "lucide-react";

export default function HalamanLaporan() {
  const { user, siap, profil } = useAuth();
  const [bulan, setBulan] = useState(tglLokal().slice(0, 7));
  const [data, setData] = useState<{ jual: Penjualan[]; keluar: Pengeluaran[]; keluarSiap: boolean } | null>(null);

  const [galat, setGalat] = useState("");

  const muat = useCallback(async () => {
    setData(null);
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
      setData({ jual, keluar: k.keluar, keluarSiap: k.siap });
    } catch (e) {
      // Jangan tampilkan laporan Rp0 seolah-olah benar
      setGalat(pesanGalat(e, "Gagal memuat laporan"));
    }
  }, [bulan]);

  useEffect(() => {
    if (user) muat();
  }, [user, muat]);

  if (siap && !user) return <main><Header judul="Laporan" /><TabJualan /><PerluMasuk pesan="Masuk untuk melihat laporan untung rugi" ikon={BarChart3} manfaat={["Untung bersih tiap bulan", "Menu paling laku dan paling untung", "Unduh untuk Excel atau Google Sheets"]} /></main>;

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
        <div className="mt-4"><Kosong ikon={BarChart3} judul="Belum ada catatan di bulan ini" teks="Laporan terisi otomatis dari catatan jualan dan pengeluaran." aksi={<Tombol href="/jualan">Catat jualan hari ini</Tombol>} /></div>
      ) : (
        <>
          {/* Layar lebar: ringkasan di kiri, tabel menu di kanan */}
          <div className="lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start lg:gap-x-6">
          <div className="lg:col-start-1 lg:row-start-1">
          <section className="nota mt-3" aria-label="Ringkasan untung rugi">
            <div className="nota-baris pt-2"><span className="text-teks-2">Uang masuk</span><span className="font-semibold tabular-nums">{rupiah(r.omzet)}</span></div>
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
                <div className="nota-baris flex-wrap text-base"><span className="font-bold">Perkiraan untung</span><span className="font-extrabold tabular-nums text-sukses">{rupiah(r.untungHpp)}</span></div>
                <p className="border-t border-dashed border-tinta/25 pt-2 pb-1 text-caption text-teks-2">
                  {data.keluarSiap ? <>Catat <Link href="/jualan/pengeluaran" className="font-semibold text-brand-700 underline">pengeluaran</Link> (bahan, gas, sewa) untuk melihat untung bersih yang sebenarnya.</> : "Hitungan dari HPP tiap menu, belum termasuk biaya lain."}
                </p>
              </>
            )}
          </section>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <Stat label="Porsi terjual" nilai={angka(r.terjual)} />
            <Stat label="Hari jualan" nilai={String(r.hariJualan)} />
            <Stat label="Rata-rata/hari" nilai={rupiah(r.rataHarian)} />
          </div>
          </div>

          {r.perMenu.length > 0 && (
            <section className="mt-6 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:mt-3">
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
                  {r.perMenu.slice(0, 10).map((m, i) => (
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
                {r.perMenu.slice(0, 5).map((m, i) => (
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
              <Link href="/jualan/analisis" className="kartu kartu-tekan mt-3 flex items-center gap-3 px-4 py-3">
                <ChartScatter size={22} className="shrink-0 text-brand-700" aria-hidden />
                <span className="flex-1 text-sm"><b className="block">Analisis menu: laris vs untung</b><span className="text-teks-2">Lihat menu andalan, yang perlu naik harga, dan saran tiap menu</span></span>
              </Link>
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
