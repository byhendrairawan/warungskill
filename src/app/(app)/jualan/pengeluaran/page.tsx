"use client";
import { useKonfirmasi, useToast } from "@/components/Umpan";
import { Chip, Kolom, Kosong, RupiahInput, Tombol, Kotak } from "@/components/dasar";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { GagalMuat, Memuat, PerluMasuk } from "@/components/ui";
import { idBaru } from "@/lib/antrean";
import { ambilSemua, db } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { rupiah } from "@/lib/hitung";
import { tglLokal } from "@/lib/menu";
import { KATEGORI_KELUAR, geserBulan, labelBulan, namaKategori, rentangBulan, type KategoriKeluar, type Pengeluaran } from "@/lib/keuangan";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { IkonDompetKeluar } from "@/components/ikon";

export default function HalamanPengeluaran() {
  const konfirmasi = useKonfirmasi();
  const toast = useToast();
  const { user, siap } = useAuth();
  const [bulan, setBulan] = useState(tglLokal().slice(0, 7));
  const [daftar, setDaftar] = useState<Pengeluaran[] | null>(null);
  const [belumAda, setBelumAda] = useState(false);
  const [f, setF] = useState({ tanggal: tglLokal(), kategori: "bahan" as KategoriKeluar, jumlah: 0, keterangan: "" });
  const [ubahId, setUbahId] = useState<string | null>(null); // catatan yang sedang diubah lewat formulir di atas
  const idCalon = useRef(""); // id catatan baru, tetap sama saat dicoba ulang supaya tidak tercatat dua kali
  const refForm = useRef<HTMLFormElement>(null);
  const [galatIsi, setGalatIsi] = useState(""); // galat isian: tampil di bawah kolom Jumlah
  const [galatSimpan, setGalatSimpan] = useState("");
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState("");

  const [bulanTermuat, setBulanTermuat] = useState(""); // bulan dari daftar yang sedang tampil
  const putaran = useRef(0);

  const muat = useCallback(async () => {
    const urutan = ++putaran.current;
    setGalat("");
    const { awal, akhir } = rentangBulan(bulan);
    try {
      const data = await ambilSemua<Pengeluaran>((sb) => sb.from("pengeluaran").select("id,tanggal,kategori,keterangan,jumlah").gte("tanggal", awal).lte("tanggal", akhir).order("tanggal", { ascending: false }).order("created_at", { ascending: false }).order("id"));
      if (urutan !== putaran.current) return; // bulan sudah diganti lagi: jangan timpa dengan jawaban yang terlambat
      setDaftar(data);
      setBulanTermuat(bulan);
    } catch (e) {
      if (urutan !== putaran.current) return;
      if (tabelBelumAda(e as { code?: string })) return setBelumAda(true);
      setGalat(pesanGalat(e, "Gagal memuat pengeluaran"));
    }
  }, [bulan]);

  useEffect(() => {
    if (user) muat();
  }, [user, muat]);

  if (siap && !user) return <main><Header judul="Pengeluaran" /><TabJualan /><PerluMasuk pesan="Masuk untuk mencatat pengeluaran usaha" ikon={IkonDompetKeluar} manfaat={["Tahu ke mana saja uang usaha keluar", "Untung bersih bulanan dihitung otomatis", "Unduh laporan untuk Excel atau Google Sheets"]} /></main>;
  if (belumAda) return <main><Header judul="Pengeluaran" /><TabJualan /><div className="kartu p-5"><p className="font-semibold">Fitur ini sedang disiapkan</p><p className="mt-1 text-sm text-teks-2">Coba lagi beberapa saat lagi.</p></div></main>;
  if (galat && !daftar) return <main><Header judul="Pengeluaran" /><TabJualan /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!daftar) return <main><Header judul="Pengeluaran" /><TabJualan /><Memuat /></main>;

  const total = daftar.reduce((s, x) => s + Number(x.jumlah), 0);
  const bulanIni = tglLokal().slice(0, 7);
  const pindah = bulanTermuat !== bulan; // sedang memuat bulan lain: jangan tampilkan angka bulan lama

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proses) return;
    if (f.jumlah <= 0) return setGalatIsi("Isi jumlah uang yang keluar dulu");
    setProses(true);
    idCalon.current ||= idBaru();
    setGalatIsi("");
    setGalatSimpan("");
    const { error } = await db()
      .then((sb) => {
        const baris = { tanggal: f.tanggal, kategori: f.kategori, jumlah: Math.round(f.jumlah), keterangan: f.keterangan.trim().slice(0, 120) || null };
        return ubahId ? sb.from("pengeluaran").update(baris).eq("id", ubahId) : sb.from("pengeluaran").upsert({ ...baris, id: idCalon.current });
      })
      .catch((e: unknown) => ({ error: e }));
    setProses(false);
    if (error) return setGalatSimpan(pesanGalat(error));
    if (!ubahId) idCalon.current = "";
    toast(ubahId ? "Perubahan tersimpan" : `Pengeluaran ${rupiah(Math.round(f.jumlah))} tercatat`);
    setF({ ...f, jumlah: 0, keterangan: "", ...(ubahId ? { tanggal: tglLokal() } : {}) });
    setUbahId(null);
    if (f.tanggal.slice(0, 7) !== bulan) setBulan(f.tanggal.slice(0, 7));
    else muat();
  };

  const mulaiUbah = (x: Pengeluaran) => {
    setUbahId(x.id);
    setF({ tanggal: x.tanggal, kategori: x.kategori as KategoriKeluar, jumlah: Number(x.jumlah), keterangan: x.keterangan ?? "" });
    setGalatIsi("");
    setGalatSimpan("");
    refForm.current?.scrollIntoView({ block: "center" });
    refForm.current?.querySelector<HTMLInputElement>("#jumlah-keluar")?.focus({ preventScroll: true });
  };
  const batalUbah = () => {
    setUbahId(null);
    setF({ ...f, tanggal: tglLokal(), jumlah: 0, keterangan: "" });
  };

  const hapus = async (x: Pengeluaran) => {
    if (!(await konfirmasi({ judul: "Hapus catatan pengeluaran ini?", isi: `${namaKategori(x.kategori)} ${rupiah(Number(x.jumlah))}`, aksi: "Hapus", bahaya: true }))) return;
    const { error } = await db()
      .then((sb) => sb.from("pengeluaran").delete().eq("id", x.id))
      .catch((e: unknown) => ({ error: e }));
    if (error) return toast(pesanGalat(error, "Gagal menghapus"), { jenis: "galat" });
    if (ubahId === x.id) batalUbah();
    muat();
    toast("Pengeluaran dihapus", {
      aksi: {
        label: "Urungkan",
        jalankan: async () => {
          const { error: e } = await db()
            .then((sb) => sb.from("pengeluaran").upsert({ id: x.id, tanggal: x.tanggal, kategori: x.kategori, jumlah: Number(x.jumlah), keterangan: x.keterangan }))
            .catch((e: unknown) => ({ error: e }));
          if (e) return toast(pesanGalat(e, "Gagal mengembalikan"), { jenis: "galat" });
          muat();
        },
      },
    });
  };

  const perTanggal = daftar.reduce<Record<string, Pengeluaran[]>>((acc, x) => ((acc[x.tanggal] ??= []).push(x), acc), {});

  return (
    <main>
      <Header judul="Pengeluaran" />
      <TabJualan />

      <div className="dua-kolom">
      <form ref={refForm} onSubmit={simpan} className={`kolom-kanan kartu space-y-3 p-4 ${ubahId ? "ring-2 ring-brand-200" : ""}`}>
        {ubahId && <p role="status" className="text-base font-extrabold">Ubah catatan pengeluaran</p>}
        <fieldset>
          <legend className="label">Untuk apa?</legend>
          <div className="flex flex-wrap gap-2">
            {KATEGORI_KELUAR.map(({ k, t }) => (
              <Chip key={k} aktif={f.kategori === k} onClick={() => setF({ ...f, kategori: k })}>{t}</Chip>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 2xl:grid-cols-2">
          <Kolom label="Jumlah" galat={galatIsi}>
            <RupiahInput id="jumlah-keluar" value={f.jumlah} onChange={(n) => { setF({ ...f, jumlah: n }); if (n > 0) setGalatIsi(""); }} />
          </Kolom>
          <Kolom label="Tanggal">
            <input id="tgl-keluar" type="date" className="input" value={f.tanggal} max={tglLokal()} onChange={(e) => setF({ ...f, tanggal: e.target.value || tglLokal() })} />
          </Kolom>
        </div>
        <Kolom label="Keterangan (opsional)">
          <input id="ket-keluar" className="input" maxLength={120} placeholder="mis. tepung 5 kg di pasar" value={f.keterangan} onChange={(e) => setF({ ...f, keterangan: e.target.value })} />
        </Kolom>
        {galatSimpan && <Kotak nada="bahaya">{galatSimpan}</Kotak>}
        {ubahId ? (
          <div className="grid grid-cols-2 gap-3">
            <Tombol varian="kedua" onClick={batalUbah}>Batal</Tombol>
            <Tombol type="submit" memuat={proses}>Simpan</Tombol>
          </div>
        ) : (
          <Tombol type="submit" penuh ikon={Plus} memuat={proses}>{proses ? "Menyimpan..." : "Catat pengeluaran"}</Tombol>
        )}
      </form>

      <section className="mt-6 lg:mt-0">
        <div className="flex items-center justify-between">
          <button onClick={() => setBulan(geserBulan(bulan, -1))} aria-label="Bulan sebelumnya" className="grid size-11 shrink-0 place-items-center rounded-full active:bg-kertas"><ChevronLeft size={20} /></button>
          <div className="text-center">
            <h2 className="text-lg font-bold capitalize">{labelBulan(bulan)}</h2>
            <p className="text-sm text-teks-2">Total keluar <b className="text-tinta">{pindah ? "…" : rupiah(total)}</b></p>
          </div>
          <button onClick={() => setBulan(geserBulan(bulan, 1))} disabled={bulan >= bulanIni} aria-label="Bulan berikutnya" className="grid size-11 shrink-0 place-items-center rounded-full active:bg-kertas disabled:opacity-30"><ChevronRight size={20} /></button>
        </div>

        {galat ? (
          <div className="mt-4"><GagalMuat pesan={galat} onUlang={muat} /></div>
        ) : pindah ? (
          <Memuat />
        ) : daftar.length === 0 ? (
          <div className="mt-4"><Kosong ikon={IkonDompetKeluar} judul="Belum ada pengeluaran bulan ini" teks="Catat setiap belanja bahan, gas, atau sewa supaya untung bersihmu kelihatan jelas." /></div>
        ) : (
          Object.entries(perTanggal).map(([tgl, isi]) => (
            <div key={tgl} className="mt-4">
              <p className="text-caption font-semibold text-teks-3">{new Date(`${tgl}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" })}</p>
              <ul className="mt-1 divide-y divide-garis border-y border-garis">
                {isi.map((x) => (
                  <li key={x.id} className="flex items-center gap-1">
                    <button type="button" onClick={() => mulaiUbah(x)} aria-label={`Ubah ${namaKategori(x.kategori)} ${rupiah(Number(x.jumlah))}`} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2.5 text-left active:bg-kertas">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{namaKategori(x.kategori)}</span>
                        {x.keterangan && <span className="line-clamp-2 text-caption text-teks-2 [overflow-wrap:anywhere]">{x.keterangan}</span>}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums">{rupiah(Number(x.jumlah))}</span>
                    </button>
                    <button onClick={() => hapus(x)} aria-label={`Hapus ${namaKategori(x.kategori)} ${rupiah(Number(x.jumlah))}`} className="grid size-11 place-items-center rounded-full text-teks-3 hover:bg-bahaya-50 hover:text-bahaya"><Trash2 size={18} /></button>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
      </div>
    </main>
  );
}
