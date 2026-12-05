"use client";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { GagalMuat, Memuat, PerluMasuk } from "@/components/ui";
import { db } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { rupiah } from "@/lib/hitung";
import { tglLokal } from "@/lib/menu";
import { KATEGORI_KELUAR, geserBulan, labelBulan, namaKategori, rentangBulan, type KategoriKeluar, type Pengeluaran } from "@/lib/keuangan";
import { ChevronLeft, ChevronRight, Plus, Receipt, Trash2 } from "lucide-react";

export default function HalamanPengeluaran() {
  const { user, siap } = useAuth();
  const [bulan, setBulan] = useState(tglLokal().slice(0, 7));
  const [daftar, setDaftar] = useState<Pengeluaran[] | null>(null);
  const [belumAda, setBelumAda] = useState(false);
  const [f, setF] = useState({ tanggal: tglLokal(), kategori: "bahan" as KategoriKeluar, jumlah: 0, keterangan: "" });
  const [status, setStatus] = useState("");
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState("");

  const muat = useCallback(async () => {
    setGalat("");
    const { awal, akhir } = rentangBulan(bulan);
    try {
      const { data, error } = await (await db()).from("pengeluaran").select("id,tanggal,kategori,keterangan,jumlah").gte("tanggal", awal).lte("tanggal", akhir).order("tanggal", { ascending: false }).order("created_at", { ascending: false }).limit(1000);
      if (tabelBelumAda(error)) return setBelumAda(true);
      if (error) throw error;
      setDaftar((data as Pengeluaran[]) ?? []);
    } catch (e) {
      setGalat(pesanGalat(e, "Gagal memuat pengeluaran"));
    }
  }, [bulan]);

  useEffect(() => {
    if (user) muat();
  }, [user, muat]);

  if (siap && !user) return <main><Header judul="Pengeluaran" /><TabJualan /><PerluMasuk pesan="Daftar gratis untuk mencatat pengeluaran usaha" ikon={Receipt} manfaat={["Tahu ke mana saja uang usaha keluar", "Untung bersih bulanan dihitung otomatis", "Unduh laporan untuk Excel atau Google Sheets"]} /></main>;
  if (belumAda) return <main><Header judul="Pengeluaran" /><TabJualan /><div className="kartu p-5"><p className="font-semibold">Fitur ini sedang disiapkan</p><p className="mt-1 text-sm text-tinta/70">Coba lagi beberapa saat lagi.</p></div></main>;
  if (galat && !daftar) return <main><Header judul="Pengeluaran" /><TabJualan /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!daftar) return <main><Header judul="Pengeluaran" /><TabJualan /><Memuat /></main>;

  const total = daftar.reduce((s, x) => s + Number(x.jumlah), 0);
  const bulanIni = tglLokal().slice(0, 7);

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.jumlah <= 0) return setStatus("Isi jumlah uang yang keluar dulu");
    setProses(true);
    setStatus("");
    const { error } = await db()
      .then((sb) => sb.from("pengeluaran").insert({ tanggal: f.tanggal, kategori: f.kategori, jumlah: Math.round(f.jumlah), keterangan: f.keterangan.trim().slice(0, 120) || null }))
      .catch((e: unknown) => ({ error: e }));
    setProses(false);
    if (error) return setStatus(pesanGalat(error));
    setStatus("Tersimpan");
    setF({ ...f, jumlah: 0, keterangan: "" });
    if (f.tanggal.slice(0, 7) !== bulan) setBulan(f.tanggal.slice(0, 7));
    else muat();
  };

  const hapus = async (id: string) => {
    if (!confirm("Hapus catatan pengeluaran ini?")) return;
    const { error } = await db()
      .then((sb) => sb.from("pengeluaran").delete().eq("id", id))
      .catch((e: unknown) => ({ error: e }));
    if (error) return setStatus(pesanGalat(error, "Gagal menghapus"));
    muat();
  };

  const perTanggal = daftar.reduce<Record<string, Pengeluaran[]>>((acc, x) => ((acc[x.tanggal] ??= []).push(x), acc), {});

  return (
    <main>
      <Header judul="Pengeluaran" />
      <TabJualan />

      <form onSubmit={simpan} className="kartu space-y-3 p-4">
        <div>
          <span className="label">Untuk apa?</span>
          <div className="flex flex-wrap gap-2">
            {KATEGORI_KELUAR.map(({ k, t }) => (
              <button type="button" key={k} onClick={() => setF({ ...f, kategori: k })} aria-pressed={f.kategori === k} className={`chip ${f.kategori === k ? "chip-aktif" : ""}`}>{t}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="jumlah-keluar">Jumlah</label>
            <div className="flex">
              <span className="grid place-items-center rounded-l-xl border border-r-0 border-garis bg-kertas px-2.5 text-sm text-tinta/70">Rp</span>
              <input id="jumlah-keluar" type="number" inputMode="numeric" min={0} className="input rounded-l-none" placeholder="0" value={f.jumlah || ""} onChange={(e) => setF({ ...f, jumlah: Math.max(0, Number(e.target.value)) })} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="tgl-keluar">Tanggal</label>
            <input id="tgl-keluar" type="date" className="input" value={f.tanggal} max={tglLokal()} onChange={(e) => setF({ ...f, tanggal: e.target.value || tglLokal() })} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="ket-keluar">Keterangan (opsional)</label>
          <input id="ket-keluar" className="input" maxLength={120} placeholder="mis. tepung 5 kg di pasar" value={f.keterangan} onChange={(e) => setF({ ...f, keterangan: e.target.value })} />
        </div>
        <button className="tombol w-full" disabled={proses}><Plus size={18} />{proses ? "Menyimpan..." : "Catat pengeluaran"}</button>
        {status && <p role="status" className={`text-center text-sm font-semibold ${status === "Tersimpan" ? "text-untung" : "text-cabai-600"}`}>{status}</p>}
      </form>

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <button onClick={() => setBulan(geserBulan(bulan, -1))} aria-label="Bulan sebelumnya" className="grid size-10 place-items-center rounded-full active:bg-kertas"><ChevronLeft size={20} /></button>
          <div className="text-center">
            <h2 className="text-lg font-bold capitalize">{labelBulan(bulan)}</h2>
            <p className="text-sm text-tinta/70">Total keluar <b className="text-tinta">{rupiah(total)}</b></p>
          </div>
          <button onClick={() => setBulan(geserBulan(bulan, 1))} disabled={bulan >= bulanIni} aria-label="Bulan berikutnya" className="grid size-10 place-items-center rounded-full active:bg-kertas disabled:opacity-30"><ChevronRight size={20} /></button>
        </div>

        {daftar.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-kertas p-4 text-center text-sm text-tinta/70">Belum ada pengeluaran bulan ini. Catat setiap belanja bahan, gas, atau sewa supaya untung bersihmu kelihatan jelas.</p>
        ) : (
          Object.entries(perTanggal).map(([tgl, isi]) => (
            <div key={tgl} className="mt-4">
              <p className="text-xs font-semibold text-tinta/65">{new Date(`${tgl}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" })}</p>
              <ul className="mt-1 divide-y divide-garis border-y border-garis">
                {isi.map((x) => (
                  <li key={x.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{namaKategori(x.kategori)}</p>
                      {x.keterangan && <p className="truncate text-xs text-tinta/70">{x.keterangan}</p>}
                    </div>
                    <p className="font-bold tabular-nums">{rupiah(Number(x.jumlah))}</p>
                    <button onClick={() => hapus(x.id)} aria-label={`Hapus ${namaKategori(x.kategori)} ${rupiah(Number(x.jumlah))}`} className="grid size-10 place-items-center rounded-lg text-tinta/55 hover:text-cabai-500"><Trash2 size={18} /></button>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
