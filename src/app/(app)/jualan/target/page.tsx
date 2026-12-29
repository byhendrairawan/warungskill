"use client";
import { NumInput } from "@/components/ui";
import { Chip, Tombol } from "@/components/dasar";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Istilah } from "@/components/Istilah";
import { Header } from "@/components/Nav";
import { ambil, ambilSemua } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import { rupiah, angka, untungAtauRugi } from "@/lib/hitung";
import { tglLokal, type Menu } from "@/lib/menu";
import { tambahHari } from "@/lib/pesanan";
import { bacaTarget, hitungTarget, tulisTarget, type MenuTarget } from "@/lib/target";
import { Target, Plus, Trash2, Check } from "lucide-react";

const PILIHAN = [100000, 200000, 300000, 500000];

export default function HalamanTarget() {
  const { user } = useAuth();
  const [untung, setUntung] = useState(200000);
  const [biaya, setBiaya] = useState(0);
  const [hari, setHari] = useState(26);
  const [menu, setMenu] = useState<MenuTarget[]>([]);
  const [dariMenu, setDariMenu] = useState(false);
  const [tersimpan, setTersimpan] = useState(false);

  useEffect(() => {
    const t = bacaTarget();
    if (t) {
      setUntung(t.untung);
      setBiaya(t.biayaBulanan);
      setHari(t.hariJualan);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setMenu((m) => (m.length ? m : [{ nama: "Menu andalan", harga: 10000, modal: 6000 }]));
      return;
    }
    // Menu jualan + berapa porsi biasa laku 30 hari terakhir sebagai bobot campuran menu
    Promise.all([
      ambil((sb) => sb.from("menu").select("*").order("urutan").order("created_at")),
      ambilSemua<{ menu_id: string | null; jumlah: number }>((sb) => sb.from("penjualan").select("menu_id,jumlah").gte("tanggal", tambahHari(tglLokal(), -30)).order("tanggal").order("id")).catch(() => []),
    ])
      .then(([m, p]) => {
        const laku: Record<string, number> = {};
        ((p ?? []) as { menu_id: string | null; jumlah: number }[]).forEach((r) => { if (r.menu_id) laku[r.menu_id] = (laku[r.menu_id] ?? 0) + r.jumlah; });
        const d = ((m ?? []) as Menu[]).map((x) => ({ nama: x.nama, harga: Number(x.harga), modal: Number(x.modal), porsi: laku[x.id] ?? 0 }));
        if (d.length) {
          setMenu(d);
          setDariMenu(true);
        } else setMenu([{ nama: "Menu andalan", harga: 10000, modal: 6000 }]);
      })
      .catch((e) => {
        laporGalat(e, "target:muat-menu");
        setMenu([{ nama: "Menu andalan", harga: 10000, modal: 6000 }]);
      });
  }, [user]);

  const hariJualan = Math.max(1, hari); // boleh kosong selama mengetik
  const h = hitungTarget(untung, menu, biaya, hariJualan);
  const simpan = () => {
    tulisTarget({ untung, biayaBulanan: biaya, hariJualan });
    setTersimpan(true);
  };
  const ubahMenu = (i: number, p: Partial<MenuTarget>) => { setMenu(menu.map((m, k) => (k === i ? { ...m, ...p } : m))); setTersimpan(false); };

  return (
    <main>
      <Header judul="Target Harian" kembali="/jualan" />
      <div className="dua-kolom lg:grid-rows-[auto_1fr]">
      <section className="kartu p-4">
        <label htmlFor="tg-untung" className="label">Mau untung bersih berapa per hari?</label>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-teks-3">Rp</span>
          <NumInput id="tg-untung" desimal={false} className="input pl-11 text-xl font-extrabold" value={untung} onChange={(n) => { setUntung(n); setTersimpan(false); }} />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PILIHAN.map((p) => <Chip key={p} aktif={untung === p} onClick={() => { setUntung(p); setTersimpan(false); }} className="min-h-11">{rupiah(p)}</Chip>)}
        </div>
        <details className="mt-3">
          <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold text-brand-700">Ada biaya tetap bulanan? (sewa, gaji, listrik)</summary>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-caption text-teks-2">Biaya per bulan<NumInput label="Biaya per bulan" desimal={false} className="input mt-1" value={biaya} placeholder="0" onChange={(n) => { setBiaya(n); setTersimpan(false); }} /></label>
            <label className="text-caption text-teks-2">Hari jualan / bulan<NumInput label="Hari jualan per bulan" desimal={false} className="input mt-1" value={hari} onChange={(n) => { setHari(Math.min(31, Math.round(n) || 0)); setTersimpan(false); }} /></label>
          </div>
          {h.biayaHarian > 0 && <p className="mt-1 text-caption text-teks-2">Biaya tetap per hari jualan: {rupiah(h.biayaHarian)}, ikut ditutup dari untung.</p>}
        </details>
      </section>

      <div className="lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1">
      <section aria-live="polite" className="mt-4 rounded-3xl bg-brand-900 p-5 text-center text-white shadow-angkat">
        {h.mustahil ? (
          <p className="text-sm">Semua menu dijual di bawah modal, jadi target tidak akan tercapai. <Link href="/hpp" className="font-bold underline">Cek HPP & harga jual</Link>.</p>
        ) : (
          <>
            <p className="text-sm text-white/75">Kamu perlu menjual</p>
            <p className="text-angka-besar font-extrabold leading-tight text-kunyit-400">{angka(h.porsi)} porsi</p>
            <p className="text-sm text-white/75">per hari · uang masuk ±{rupiah(h.omzet)}</p>
            <p className="mt-1 text-caption text-white/60">Rata-rata untung {rupiah(h.untungPerPorsi)} per porsi</p>
          </>
        )}
      </section>

      {h.perMenu.length > 1 && (
        <section className="kartu mt-4 p-4">
          <h2 className="font-extrabold">Pembagian per menu</h2>
          <p className="text-caption text-teks-2">{dariMenu ? "Mengikuti menu yang paling laku 30 hari terakhir." : "Dibagi rata antar menu."}</p>
          <ul className="mt-2 divide-y divide-garis">
            {h.perMenu.map((m, i) => (
              <li key={i} className="flex items-baseline justify-between gap-3 py-2 text-sm"><span className="min-w-0 flex-1 font-semibold">{m.nama}</span><span className="shrink-0 text-right"><b className="text-base">{angka(m.porsi)}</b> porsi <span className={`block text-caption ${Math.round(m.untung) < 0 ? "text-bahaya" : "text-untung"}`}>{untungAtauRugi(m.untung)}</span></span></li>
            ))}
          </ul>
        </section>
      )}

      </div>

      <div>
      <section className="kartu mt-4 p-4 lg:mt-4!">
        <h2 className="font-extrabold">Menu yang dijual</h2>
        {!user && <p className="text-caption text-teks-2">Isi harga & modal menumu. Masuk supaya menu jualan terisi otomatis.</p>}
        <ul className="mt-2 grid grid-cols-1 gap-2 xl:grid-cols-2">
          {menu.map((m, i) => (
            <li key={i} className="rounded-2xl bg-kertas/60 p-2">
              <div className="flex gap-2">
                <input aria-label="Nama menu" className="input flex-1 py-2" value={m.nama} onChange={(e) => ubahMenu(i, { nama: e.target.value })} />
                {menu.length > 1 && <button type="button" aria-label={`Hapus ${m.nama}`} onClick={() => { setMenu(menu.filter((_, k) => k !== i)); setTersimpan(false); }} className="grid size-11 place-items-center rounded-lg text-teks-3"><Trash2 size={16} /></button>}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-caption text-teks-2">Harga jual<NumInput label="Harga jual" desimal={false} className="input mt-0.5 py-2" value={m.harga} onChange={(n) => ubahMenu(i, { harga: n })} /></label>
                <label className="text-caption text-teks-2">Modal / porsi<NumInput label="Modal per porsi" desimal={false} className="input mt-0.5 py-2" value={m.modal} onChange={(n) => ubahMenu(i, { modal: n })} /></label>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => { setMenu([...menu, { nama: `Menu ${menu.length + 1}`, harga: 0, modal: 0 }]); setTersimpan(false); }} className="mt-2 -ml-2 flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-bold text-brand-700"><Plus size={16} />Tambah menu</button>
      </section>

      <Istilah kata={["untungBersih", "omzet", "biayaTetap", "hpp"]} className="mt-2" />
      <Tombol penuh className="mt-2" ikon={tersimpan ? Check : Target} onClick={simpan}>{tersimpan ? "Target tersimpan" : "Pasang sebagai target harian"}</Tombol>
      <p className="mt-2 text-center text-caption text-teks-3">Kemajuan target tampil di Beranda dan di mode Kasir.</p>
      </div>
      </div>
    </main>
  );
}
