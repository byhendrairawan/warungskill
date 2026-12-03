"use client";
import { pesanGalat } from "@/lib/galat";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan } from "@/components/TabJualan";
import { FotoMenu, Memuat, PerluMasuk } from "@/components/ui";
import { db } from "@/lib/db";
import { rupiah } from "@/lib/hitung";
import { tglLokal, type Menu, type Penjualan } from "@/lib/menu";
import { Minus, Plus, Settings2, Save, Wallet } from "lucide-react";

export default function CatatJualan() {
  const { user, siap } = useAuth();
  const [menu, setMenu] = useState<Menu[] | null>(null);
  const [tgl, setTgl] = useState(tglLokal());
  const [qty, setQtyRaw] = useState<Record<string, number>>({});
  const [riwayat, setRiwayat] = useState<Penjualan[]>([]);
  const [status, setStatusRaw] = useState("");
  const setStatus = (v: string) => setStatusRaw(v);
  const setQty = (q: Record<string, number>) => { setQtyRaw(q); setStatusRaw(""); };

  const muat = useCallback(async () => {
    const sb = await db();
    const awal = new Date();
    awal.setDate(awal.getDate() - 6);
    const [{ data: m }, { data: p }] = await Promise.all([
      sb.from("menu").select("*").order("urutan").order("created_at"),
      sb.from("penjualan").select("*").gte("tanggal", tglLokal(awal)).order("tanggal"),
    ]);
    setMenu((m as Menu[]) ?? []);
    setRiwayat((p as Penjualan[]) ?? []);
  }, []);

  useEffect(() => {
    if (user) muat();
  }, [user, muat]);

  useEffect(() => {
    if (!user) return;
    setStatusRaw("");
    db().then((sb) => sb.from("penjualan").select("menu_id,jumlah").eq("tanggal", tgl)).then(({ data }) => {
      const q: Record<string, number> = {};
      (data ?? []).forEach((r) => { if (r.menu_id) q[r.menu_id] = (q[r.menu_id] ?? 0) + r.jumlah; });
      setQtyRaw(q);
    });
  }, [tgl, user]);

  if (siap && !user) return <main><Header judul="Catat Jualan" /><PerluMasuk pesan="Daftar gratis untuk mencatat jualan harian" ikon={Wallet} manfaat={["Untung harian dihitung otomatis", "Lihat menu paling laku", "Catat dalam beberapa ketukan, cocok di dapur"]} /></main>;
  if (!menu) return <main><Header judul="Catat Jualan" /><Memuat /></main>;

  const omzet = menu.reduce((s, m) => s + (qty[m.id] ?? 0) * m.harga, 0);
  const modal = menu.reduce((s, m) => s + (qty[m.id] ?? 0) * m.modal, 0);

  const simpan = async () => {
    setStatus("Menyimpan...");
    const sb = await db();
    // Simpan dulu catatan baru, baru hapus yang lama: kalau gagal di tengah, data hari ini tidak hilang.
    const { data: lama, error: eLama } = await sb.from("penjualan").select("id").eq("tanggal", tgl);
    if (eLama) return setStatus(pesanGalat(eLama));
    const rows = menu.filter((m) => (qty[m.id] ?? 0) > 0).map((m) => ({ menu_id: m.id, nama_menu: m.nama, tanggal: tgl, jumlah: qty[m.id], harga: m.harga, modal: m.modal }));
    if (rows.length) {
      const { error } = await sb.from("penjualan").insert(rows);
      if (error) return setStatus(pesanGalat(error));
    }
    const idLama = (lama ?? []).map((x: { id: string }) => x.id);
    if (idLama.length) {
      const { error: eDel } = await sb.from("penjualan").delete().in("id", idLama);
      if (eDel) return setStatus(pesanGalat(eDel));
    }
    setStatus("Tersimpan");
    muat();
  };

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

  return (
    <main>
      <Header judul="Catat Jualan" kanan={<Link href="/jualan/menu" className="flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold shadow-lembut active:bg-kertas"><Settings2 size={16} />Menu</Link>} />
      <TabJualan />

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
            <button key={h.k} onClick={() => setTgl(h.k)} className="group flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${h.k}: ${rupiah(h.o)}`}>
              <div className="relative w-full flex-1">
                <div className="absolute inset-x-0 bottom-0 rounded-t-md bg-brand-200" style={{ height: `${(h.o / maks) * 100}%` }} />
                <div className="absolute inset-x-1 bottom-0 rounded-t-md bg-untung" style={{ height: `${(Math.max(0, h.u) / maks) * 100}%` }} />
              </div>
              <span className={`text-[11px] ${h.k === tgl ? "font-bold text-brand-600" : "text-tinta/65"}`}>{h.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-4">
        <label className="label">Tanggal</label>
        <input aria-label="Tanggal" type="date" className="input" value={tgl} max={tglLokal()} onChange={(e) => setTgl(e.target.value)} />
      </section>

      {menu.length === 0 ? (
        <div className="kartu mt-4 p-5 text-center">
          <p className="font-semibold">Belum ada menu jualan</p>
          <p className="mt-1 text-sm text-tinta/70">Tambahkan menu dan harganya dulu, atau pilih dari resep lalu tekan &quot;Jadikan menu jualan&quot;.</p>
          <Link href="/jualan/menu" className="tombol mt-3">Tambah menu</Link>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {menu.map((m) => (
            <li key={m.id} className="kartu flex items-center gap-3 p-3">
              <FotoMenu m={m} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{m.nama}</p>
                <p className="text-xs text-tinta/70">{rupiah(m.harga)} · untung {rupiah(m.harga - m.modal)}</p>
              </div>
              <div className="flex items-center gap-1">
                <button aria-label={`Kurangi ${m.nama}`} className="grid size-11 place-items-center rounded-full bg-kertas text-tinta transition active:scale-90" onClick={() => setQty({ ...qty, [m.id]: Math.max(0, (qty[m.id] ?? 0) - 1) })}><Minus size={16} /></button>
                <input aria-label={`Jumlah ${m.nama} terjual`} type="number" inputMode="numeric" onFocus={(e) => e.currentTarget.select()} className="h-11 w-14 rounded-2xl border border-garis bg-white text-center text-base font-extrabold outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100" value={qty[m.id] ?? 0} onChange={(e) => setQty({ ...qty, [m.id]: Math.max(0, Number(e.target.value)) })} />
                <button aria-label={`Tambah ${m.nama}`} className="grid size-11 place-items-center rounded-full bg-brand-600 text-white shadow-[0_4px_12px_rgb(201_74_10/.3)] transition active:scale-90" onClick={() => setQty({ ...qty, [m.id]: (qty[m.id] ?? 0) + 1 })}><Plus size={16} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {menu.length > 0 && (
        <section className="sticky bottom-[92px] mt-4 rounded-2xl bg-brand-900 p-4 text-white shadow-lg">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><p className="text-[11px] text-white/60">Uang masuk</p><p className="font-extrabold">{rupiah(omzet)}</p></div>
            <div><p className="text-[11px] text-white/60">Modal</p><p className="font-extrabold">{rupiah(modal)}</p></div>
            <div><p className="text-[11px] text-white/60">Untung</p><p className="font-extrabold text-kunyit-400">{rupiah(omzet - modal)}</p></div>
          </div>
          <button className="tombol mt-3 w-full" onClick={simpan}><Save size={18} />{status || "Simpan catatan"}</button>
        </section>
      )}
    </main>
  );
}
