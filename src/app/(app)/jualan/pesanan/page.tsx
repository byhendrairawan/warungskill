"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { GagalMuat, LembarBawah, Memuat, PerluMasuk } from "@/components/ui";
import { ambil, db } from "@/lib/db";
import { BATAS } from "@/lib/batas";
import { pesanGalat } from "@/lib/galat";
import { laporGalat } from "@/lib/lapor";
import { rupiah } from "@/lib/hitung";
import { tglLokal, type Menu } from "@/lib/menu";
import { linkWa } from "@/lib/wa";
import { aturJadwal } from "@/lib/pengingat";
import { antriJualan } from "@/lib/antrean";
import {
  JUDUL_KELOMPOK, LABEL_BAYAR, kelompokPesanan, rekapMasak, sisaBayar, statusBayar, tambahHari, teksKonfirmasi, teksPengingat, teksRekap, tglPanjang, totalItem,
  type ItemPesanan, type Kelompok, type Pesanan,
} from "@/lib/pesanan";
import { ClipboardList, Plus, Minus, MessageCircle, CheckCircle2, Pencil, ChefHat, Share2, Clock, Wallet, Trash2 } from "lucide-react";

type Pelanggan = { id: string; nama: string; wa: string | null };

const KOSONG = (): Omit<Pesanan, "id"> => ({ pelanggan_id: null, nama: "", wa: "", ambil_tgl: tambahHari(tglLokal(), 1), ambil_jam: "", items: [], total: 0, dibayar: 0, status: "baru", catatan: "", dicatat: false });

const WARNA_BAYAR = { belum: "bg-cabai-500/10 text-cabai-600", dp: "bg-kunyit-100 text-tinta", lunas: "bg-untung-50 text-untung" } as const;

export default function HalamanPesanan() {
  const { user, siap, profil } = useAuth();
  const [daftar, setDaftar] = useState<Pesanan[] | null>(null);
  const [menu, setMenu] = useState<Menu[]>([]);
  const [pelanggan, setPelanggan] = useState<Pelanggan[]>([]);
  const [belumAda, setBelumAda] = useState(false);
  const [galat, setGalat] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState<(Omit<Pesanan, "id"> & { id?: string }) | null>(null);
  const hariIni = tglLokal();
  const [tglRekap, setTglRekap] = useState(hariIni);
  const sibuk = useRef(new Set<string>()); // pesanan yang sedang diproses (cegah ketuk dobel)

  const muat = useCallback(async () => {
    setGalat("");
    const sb = await db().catch(() => null);
    if (!sb) return setGalat("Gagal memuat. Periksa internet.");
    const dari = tambahHari(tglLokal(), -30);
    const { data, error } = await sb.from("pesanan").select("*").gte("ambil_tgl", dari).order("ambil_tgl").order("ambil_jam", { nullsFirst: false }).order("created_at");
    if (error) {
      if (tabelBelumAda(error)) return setBelumAda(true);
      return setGalat(pesanGalat(error, "Gagal memuat pesanan"));
    }
    setDaftar((data as Pesanan[]).map((p) => ({ ...p, total: Number(p.total), dibayar: Number(p.dibayar), items: Array.isArray(p.items) ? p.items : [] })));
    ambil((s) => s.from("menu").select("*").order("urutan").order("created_at")).then((m) => setMenu((m as Menu[]) ?? [])).catch((e) => laporGalat(e, "pesanan:menu"));
    ambil((s) => s.from("pelanggan").select("id,nama,wa").order("nama").limit(1000))
      .then((p) => setPelanggan((p as Pelanggan[]) ?? []))
      .catch(() => {}); // tabel pelanggan opsional
  }, []);

  useEffect(() => {
    if (user) muat();
  }, [user, muat]);

  // Pengingat di HP: sore sebelum hari ambil & pagi hari ambil
  useEffect(() => {
    if (!daftar) return;
    const perTgl = new Map<string, Pesanan[]>();
    daftar.filter((p) => p.status === "baru" && p.ambil_tgl >= hariIni).forEach((p) => perTgl.set(p.ambil_tgl, [...(perTgl.get(p.ambil_tgl) ?? []), p]));
    const jadwal = [...perTgl.entries()].flatMap(([tgl, ps]) => {
      const total = rekapMasak(ps, tgl).map((r) => `${r.nama} ${r.jumlah}`).join(", ");
      const [y, m, d] = tgl.split("-").map(Number);
      return [
        { id: `po-${tgl}-h1`, waktu: new Date(y, m - 1, d - 1, 18, 0).getTime(), judul: `Besok ${ps.length} pesanan diambil`, isi: `Siapkan bahan: ${total}`.slice(0, 180), url: "/jualan/pesanan" },
        { id: `po-${tgl}-h0`, waktu: new Date(y, m - 1, d, 7, 0).getTime(), judul: `Hari ini ${ps.length} pesanan diambil`, isi: ps.map((p) => `${p.nama}${p.ambil_jam ? ` (${p.ambil_jam})` : ""}`).join(", ").slice(0, 180), url: "/jualan/pesanan" },
      ];
    });
    aturJadwal("po-", jadwal);
  }, [daftar, hariIni]);

  const kelompok = useMemo(() => {
    const g: Record<Kelompok, Pesanan[]> = { terlambat: [], "hari-ini": [], besok: [], nanti: [], selesai: [] };
    (daftar ?? []).forEach((p) => g[kelompokPesanan(p, hariIni)].push(p));
    g.selesai.reverse();
    return g;
  }, [daftar, hariIni]);
  const rekap = useMemo(() => rekapMasak((daftar ?? []).filter((p) => p.status === "baru"), tglRekap), [daftar, tglRekap]);

  const judul = <Header judul="Pesanan PO" kanan={<button onClick={() => setForm(KOSONG())} className="flex min-h-11 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-sm font-bold text-white shadow-lembut active:scale-95"><Plus size={16} />Baru</button>} />;
  if (siap && !user) return <main><Header judul="Pesanan PO" /><TabJualan /><PerluMasuk pesan="Daftar gratis untuk mencatat pesanan PO" ikon={ClipboardList} manfaat={["DP & pelunasan tercatat rapi", "Rekap masak otomatis per tanggal", "Kirim pengingat ambil ke pelanggan lewat WA"]} /></main>;
  if (belumAda) return <main><Header judul="Pesanan PO" /><TabJualan /><div className="kartu p-5"><p className="font-semibold">Fitur ini sedang disiapkan</p><p className="mt-1 text-sm text-tinta/70">Coba lagi beberapa saat lagi.</p></div></main>;
  if (galat && !daftar) return <main><Header judul="Pesanan PO" /><TabJualan /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!daftar) return <main><Header judul="Pesanan PO" /><TabJualan /><Memuat /></main>;

  const ubah = async (p: Pesanan, perubahan: Partial<Pesanan>, pesan: string) => {
    setStatus("Menyimpan...");
    const { error } = await (await db()).from("pesanan").update({ ...perubahan, updated_at: new Date().toISOString() }).eq("id", p.id);
    if (error) return setStatus(pesanGalat(error));
    setDaftar((d) => d!.map((x) => (x.id === p.id ? { ...x, ...perubahan } : x)));
    setStatus(pesan);
  };

  /** Selesai: tandai selesai & masukkan ke catatan jualan hari ini (sekali saja) */
  const selesai = async (p: Pesanan) => {
    if (sibuk.current.has(p.id)) return; // ketuk dobel tidak boleh mencatat jualan dua kali
    sibuk.current.add(p.id);
    setStatus("Menyimpan...");
    try {
      const sb = await db();
      // Tandai "dicatat" dulu, dengan syarat belum pernah dicatat: kalau HP lain / ketukan lain sudah
      // mencatatnya, baris tidak berubah dan jualan tidak ditambahkan lagi.
      const { data: kunci, error: eKunci } = await sb.from("pesanan").update({ status: "selesai", dicatat: true, updated_at: new Date().toISOString() }).eq("id", p.id).eq("dicatat", false).select("id");
      if (eKunci) throw eKunci;
      if (kunci?.length) {
        const rows = p.items.filter((i) => i.jumlah > 0).map((i) => ({ menu_id: i.menu_id && menu.some((m) => m.id === i.menu_id) ? i.menu_id : null, nama_menu: i.nama.slice(0, 80), tanggal: tglLokal(), jumlah: i.jumlah, harga: i.harga, modal: i.modal }));
        if (rows.length) {
          const { error } = await antriJualan(async () => await sb.from("penjualan").insert(rows));
          if (error) {
            // Gagal mencatat jualan: kembalikan tanda supaya bisa dicoba lagi
            await sb.from("pesanan").update({ status: p.status, dicatat: false }).eq("id", p.id);
            throw error;
          }
        }
      } else {
        const { error } = await sb.from("pesanan").update({ status: "selesai", updated_at: new Date().toISOString() }).eq("id", p.id);
        if (error) throw error;
      }
      setDaftar((d) => d!.map((x) => (x.id === p.id ? { ...x, status: "selesai", dicatat: true } : x)));
      setStatus(`Pesanan ${p.nama} selesai & masuk catatan jualan hari ini.`);
    } catch (e) {
      setStatus(pesanGalat(e));
    } finally {
      sibuk.current.delete(p.id);
    }
  };

  const hapus = async (p: Pesanan) => {
    if (!confirm(`Hapus pesanan ${p.nama}?`)) return;
    const { error } = await (await db()).from("pesanan").delete().eq("id", p.id);
    if (error) return setStatus(pesanGalat(error, "Gagal menghapus"));
    setDaftar((d) => d!.filter((x) => x.id !== p.id));
    setForm(null);
  };

  const urutTgl = Array.from({ length: 7 }, (_, i) => tambahHari(hariIni, i));
  const aktif = daftar.filter((p) => p.status === "baru");
  const piutang = aktif.reduce((s, p) => s + sisaBayar(p), 0);

  return (
    <main>
      {judul}
      <TabJualan />

      <section className="grid grid-cols-3 gap-2">
        <div className="kartu p-3"><p className="text-[11px] text-tinta/70">Aktif</p><p className="text-lg font-extrabold">{aktif.length}</p></div>
        <div className="kartu p-3"><p className="text-[11px] text-tinta/70">Diambil hari ini</p><p className="text-lg font-extrabold">{kelompok["hari-ini"].length}</p></div>
        <div className="kartu p-3"><p className="text-[11px] text-tinta/70">Belum dibayar</p><p className="text-lg font-extrabold text-cabai-600">{rupiah(piutang)}</p></div>
      </section>

      <section aria-labelledby="judul-rekap" className="kartu mt-4 p-4">
        <div className="flex items-center justify-between">
          <h2 id="judul-rekap" className="flex items-center gap-2 font-extrabold"><ChefHat size={18} className="text-brand-700" />Rekap masak</h2>
          {rekap.length > 0 && <a href={linkWa("", teksRekap(rekap, tglRekap))} target="_blank" rel="noreferrer" className="flex min-h-10 items-center gap-1 text-sm font-bold text-brand-700"><Share2 size={16} />Kirim</a>}
        </div>
        <div className="gulir-x -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 pb-1">
          {urutTgl.map((t, i) => (
            <button key={t} type="button" aria-pressed={tglRekap === t} onClick={() => setTglRekap(t)} className={`chip min-h-10 shrink-0 text-xs ${tglRekap === t ? "chip-aktif" : "bg-kertas shadow-none"}`}>
              {i === 0 ? "Hari ini" : i === 1 ? "Besok" : new Date(t + "T00:00").toLocaleDateString("id-ID", { weekday: "short", day: "numeric" })}
            </button>
          ))}
        </div>
        {rekap.length === 0 ? (
          <p className="mt-2 text-sm text-tinta/70">Tidak ada pesanan untuk {tglPanjang(tglRekap)}.</p>
        ) : (
          <ul className="mt-2 divide-y divide-garis">
            {rekap.map((r) => (
              <li key={r.nama} className="flex items-baseline justify-between py-2 text-sm">
                <span className="font-semibold">{r.nama}</span>
                <span><b className="text-base">{r.jumlah}</b> <span className="text-xs text-tinta/65">dari {r.pesanan} pesanan</span></span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {status && <p role="status" className="mt-3 text-center text-sm font-semibold text-tinta/80">{status}</p>}

      {daftar.length === 0 ? (
        <div className="kartu mt-4 p-5 text-center">
          <p className="font-semibold">Belum ada pesanan</p>
          <p className="mt-1 text-sm text-tinta/70">Catat pesanan PO dari WhatsApp di sini: tanggal ambil, DP, dan isinya. Rekap masak dibuat otomatis.</p>
          <button className="tombol mt-3" onClick={() => setForm(KOSONG())}><Plus size={18} />Catat pesanan pertama</button>
        </div>
      ) : (
        (Object.keys(kelompok) as Kelompok[]).filter((k) => kelompok[k].length).map((k) => (
          <section key={k} aria-label={JUDUL_KELOMPOK[k]} className="mt-5">
            <h2 className={`text-base font-extrabold ${k === "terlambat" ? "text-cabai-600" : ""}`}>{JUDUL_KELOMPOK[k]} <span className="text-sm font-semibold text-tinta/65">({kelompok[k].length})</span></h2>
            <ul className="mt-2 space-y-2">
              {kelompok[k].map((p) => <KartuPesanan key={p.id} p={p} usaha={profil?.nama_usaha ?? ""} buka={() => setForm(p)} lunas={() => ubah(p, { dibayar: p.total }, `Pesanan ${p.nama} lunas.`)} selesai={() => selesai(p)} />)}
            </ul>
          </section>
        ))
      )}

      <LembarBawah buka={!!form} tutup={() => setForm(null)} judul={form?.id ? "Ubah pesanan" : "Pesanan baru"}>
        {form && (
          <FormPesanan
            key={form.id ?? "baru"}
            awal={form}
            menu={menu}
            pelanggan={pelanggan}
            hapus={form.id ? () => hapus(form as Pesanan) : undefined}
            selesai={(p, baru) => {
              setDaftar((d) => (baru ? [...d!, p] : d!.map((x) => (x.id === p.id ? p : x))).sort((a, b) => a.ambil_tgl.localeCompare(b.ambil_tgl) || (a.ambil_jam ?? "").localeCompare(b.ambil_jam ?? "")));
              setForm(null);
              setStatus(baru ? `Pesanan ${p.nama} tersimpan.` : "Perubahan tersimpan.");
              if (baru && p.wa) setStatus(`Pesanan ${p.nama} tersimpan. Kirim konfirmasi lewat tombol WA di kartunya.`);
            }}
            pelangganBaru={(x) => setPelanggan((d) => [...d, x])}
          />
        )}
      </LembarBawah>
      <p className="mt-6 text-center text-xs text-tinta/65">Pesanan selesai otomatis masuk <Link href="/jualan" className="font-bold underline">catatan jualan</Link> hari itu.</p>
    </main>
  );
}

function KartuPesanan({ p, usaha, buka, lunas, selesai }: { p: Pesanan; usaha: string; buka: () => void; lunas: () => void; selesai: () => void }) {
  const sb = statusBayar(p);
  const sisa = sisaBayar(p);
  const aktif = p.status === "baru";
  return (
    <li className={`kartu p-3.5 ${aktif ? "" : "opacity-75"}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{p.nama}</p>
          <p className="flex items-center gap-1 text-xs text-tinta/70"><Clock size={12} aria-hidden />{tglPanjang(p.ambil_tgl)}{p.ambil_jam ? `, ${p.ambil_jam}` : ""}{p.status === "batal" ? " · batal" : ""}</p>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${WARNA_BAYAR[sb]}`}>{LABEL_BAYAR[sb]}</span>
        <button type="button" onClick={buka} aria-label={`Ubah pesanan ${p.nama}`} className="-mt-1 -mr-1 grid size-10 place-items-center rounded-full text-tinta/65 active:bg-kertas"><Pencil size={16} /></button>
      </div>
      <p className="mt-1.5 text-sm">{p.items.filter((i) => i.jumlah > 0).map((i) => `${i.nama} ×${i.jumlah}`).join(", ") || "-"}</p>
      {p.catatan && <p className="mt-1 text-xs text-tinta/70">Catatan: {p.catatan}</p>}
      <p className="mt-1.5 text-sm">Total <b>{rupiah(p.total)}</b>{sb !== "lunas" && sb !== "belum" ? ` · DP ${rupiah(p.dibayar)}` : ""}{sisa > 0 && aktif ? <span className="text-cabai-600"> · sisa {rupiah(sisa)}</span> : ""}</p>
      {aktif && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {p.wa && <a href={linkWa(p.wa, p.ambil_tgl <= tambahHari(tglLokal(), 1) ? teksPengingat(p, usaha) : teksKonfirmasi(p, usaha))} target="_blank" rel="noreferrer" className="chip min-h-10 text-xs"><MessageCircle size={15} />{p.ambil_tgl <= tambahHari(tglLokal(), 1) ? "Ingatkan" : "Konfirmasi"}</a>}
          {sisa > 0 && <button type="button" onClick={lunas} className="chip min-h-10 text-xs"><Wallet size={15} />Terima pelunasan</button>}
          <button type="button" onClick={selesai} className="chip min-h-10 bg-untung text-xs text-white"><CheckCircle2 size={15} />Selesai</button>
        </div>
      )}
    </li>
  );
}

function FormPesanan({ awal, menu, pelanggan, selesai, hapus, pelangganBaru }: {
  awal: Omit<Pesanan, "id"> & { id?: string };
  menu: Menu[];
  pelanggan: Pelanggan[];
  selesai: (p: Pesanan, baru: boolean) => void;
  hapus?: () => void;
  pelangganBaru: (p: Pelanggan) => void;
}) {
  const [f, setF] = useState({ ...awal, wa: awal.wa ?? "", ambil_jam: awal.ambil_jam ?? "", catatan: awal.catatan ?? "" });
  const [lain, setLain] = useState({ nama: "", harga: 0 });
  const [proses, setProses] = useState(false);
  const [err, setErr] = useState("");
  const total = totalItem(f.items);
  const jumlahDari = (id: string) => f.items.find((i) => i.menu_id === id)?.jumlah ?? 0;
  const aturMenu = (m: Menu, n: number) => {
    const ada = f.items.some((i) => i.menu_id === m.id);
    const items: ItemPesanan[] = ada
      ? f.items.map((i) => (i.menu_id === m.id ? { ...i, jumlah: Math.max(0, n) } : i)).filter((i) => i.jumlah > 0 || i.menu_id !== m.id)
      : [...f.items, { menu_id: m.id, nama: m.nama, jumlah: Math.max(0, n), harga: Number(m.harga), modal: Number(m.modal) }];
    setF({ ...f, items: items.filter((i) => i.jumlah > 0) });
  };
  const pilihPelanggan = (nama: string) => {
    const p = pelanggan.find((x) => x.nama.toLowerCase() === nama.trim().toLowerCase());
    setF({ ...f, nama, pelanggan_id: p?.id ?? null, wa: p?.wa ?? f.wa });
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proses) return;
    setErr("");
    if (!f.nama.trim()) return setErr("Isi nama pemesan.");
    if (!f.items.length) return setErr("Pilih minimal satu menu.");
    if (!f.ambil_tgl) return setErr("Isi tanggal ambil.");
    setProses(true);
    try {
      const sb = await db();
      let pelanggan_id = f.pelanggan_id;
      // Pemesan baru otomatis masuk daftar pelanggan (bila fitur pelanggan sudah aktif)
      if (!pelanggan_id) {
        const { data, error } = await sb.from("pelanggan").insert({ nama: f.nama.trim().slice(0, 80), wa: f.wa.trim() || null }).select("id,nama,wa").single();
        if (!error && data) {
          pelanggan_id = data.id;
          setF((x) => ({ ...x, pelanggan_id: data.id })); // bila simpan pesanan gagal, coba lagi tidak membuat pelanggan dobel
          pelangganBaru(data as Pelanggan);
        }
      }
      const row = {
        pelanggan_id, nama: f.nama.trim(), wa: f.wa.replace(/[^\d+]/g, "") || null, ambil_tgl: f.ambil_tgl, ambil_jam: f.ambil_jam || null,
        items: f.items, total, dibayar: Math.min(Math.max(0, f.dibayar), total), catatan: f.catatan.trim() || null, updated_at: new Date().toISOString(),
      };
      if (f.id) {
        const { error } = await sb.from("pesanan").update(row).eq("id", f.id);
        if (error) throw error;
        selesai({ ...(f as Pesanan), ...row }, false);
      } else {
        const { data, error } = await sb.from("pesanan").insert({ ...row, status: "baru" }).select("*").single();
        if (error) throw error;
        selesai({ ...(data as Pesanan), total: Number(data.total), dibayar: Number(data.dibayar) }, true);
      }
    } catch (e) {
      setErr(pesanGalat(e));
    } finally {
      setProses(false);
    }
  };

  return (
    <form onSubmit={simpan} className="mt-2 space-y-3">
      <datalist id="daftar-pelanggan">{pelanggan.map((p) => <option key={p.id} value={p.nama} />)}</datalist>
      <div className="grid grid-cols-[1.3fr_1fr] gap-2">
        <div><label htmlFor="po-nama" className="label">Nama pemesan</label><input id="po-nama" list="daftar-pelanggan" className="input" maxLength={BATAS.pesanan.nama} value={f.nama} onChange={(e) => pilihPelanggan(e.target.value)} autoComplete="off" /></div>
        <div><label htmlFor="po-wa" className="label">WhatsApp</label><input id="po-wa" className="input" inputMode="tel" maxLength={BATAS.pesanan.wa} value={f.wa} placeholder="0812…" onChange={(e) => setF({ ...f, wa: e.target.value })} /></div>
      </div>
      <div className="grid grid-cols-[1.3fr_1fr] gap-2">
        <div><label htmlFor="po-tgl" className="label">Tanggal ambil</label><input id="po-tgl" type="date" className="input" value={f.ambil_tgl} onChange={(e) => setF({ ...f, ambil_tgl: e.target.value })} /></div>
        <div><label htmlFor="po-jam" className="label">Jam (opsional)</label><input id="po-jam" type="time" className="input" value={f.ambil_jam} onChange={(e) => setF({ ...f, ambil_jam: e.target.value })} /></div>
      </div>

      <div>
        <p className="label">Isi pesanan</p>
        {menu.length === 0 && <p className="text-xs text-tinta/70">Belum ada menu jualan. <Link href="/jualan/menu" className="font-bold underline">Tambah menu</Link> atau tulis item di bawah.</p>}
        <ul className="space-y-1.5">
          {menu.map((m) => {
            const n = jumlahDari(m.id);
            return (
              <li key={m.id} className={`flex items-center gap-2 rounded-2xl px-3 py-1.5 ${n ? "bg-brand-50" : "bg-white"}`}>
                <span className="min-w-0 flex-1 text-sm"><span className="block truncate font-semibold">{m.nama}</span><span className="text-xs text-tinta/65">{rupiah(m.harga)}</span></span>
                <button type="button" aria-label={`Kurangi ${m.nama}`} onClick={() => aturMenu(m, n - 1)} className="grid size-10 place-items-center rounded-full bg-kertas"><Minus size={15} /></button>
                <input aria-label={`Jumlah ${m.nama}`} type="number" inputMode="numeric" className="h-10 w-14 rounded-xl border border-garis bg-white text-center font-extrabold" value={n || ""} placeholder="0" onChange={(e) => aturMenu(m, Math.round(Number(e.target.value)) || 0)} />
                <button type="button" aria-label={`Tambah ${m.nama}`} onClick={() => aturMenu(m, n + 1)} className="grid size-10 place-items-center rounded-full bg-brand-600 text-white"><Plus size={15} /></button>
              </li>
            );
          })}
          {f.items.filter((i) => !i.menu_id).map((i, k) => (
            <li key={`lain-${k}`} className="flex items-center gap-2 rounded-2xl bg-brand-50 px-3 py-2 text-sm">
              <span className="flex-1 font-semibold">{i.nama} ×{i.jumlah}</span><span>{rupiah(i.harga * i.jumlah)}</span>
              <button type="button" aria-label={`Hapus ${i.nama}`} onClick={() => setF({ ...f, items: f.items.filter((x) => x !== i) })} className="grid size-9 place-items-center rounded-full text-tinta/65"><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
        <div className="mt-2 grid grid-cols-[1fr_6.5rem_auto] gap-2">
          <input aria-label="Item lain" className="input py-2 text-sm" placeholder="Item lain / ongkir" value={lain.nama} onChange={(e) => setLain({ ...lain, nama: e.target.value })} />
          <input aria-label="Harga item lain" type="number" inputMode="numeric" className="input py-2 text-sm" placeholder="Harga" value={lain.harga || ""} onChange={(e) => setLain({ ...lain, harga: Number(e.target.value) })} />
          <button type="button" aria-label="Tambah item lain" disabled={!lain.nama.trim() || lain.harga <= 0} onClick={() => { setF({ ...f, items: [...f.items, { menu_id: null, nama: lain.nama.trim().slice(0, 80), jumlah: 1, harga: lain.harga, modal: /ongkir|antar|kirim/i.test(lain.nama) ? lain.harga : 0 }] }); setLain({ nama: "", harga: 0 }); }} className="grid size-11 place-items-center rounded-full bg-white shadow-lembut disabled:opacity-40"><Plus size={18} /></button>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-3 shadow-lembut">
        <div className="flex items-baseline justify-between"><span className="text-sm">Total</span><b className="text-xl">{rupiah(total)}</b></div>
        <p className="label mt-2">Sudah dibayar</p>
        <div className="flex flex-wrap gap-1.5">
          {[["Belum", 0], ["DP 50%", Math.round(total / 2 / 500) * 500], ["Lunas", total]].map(([t, v]) => (
            <button key={t as string} type="button" aria-pressed={f.dibayar === v} onClick={() => setF({ ...f, dibayar: v as number })} className={`chip min-h-10 text-xs ${f.dibayar === v ? "chip-aktif" : "bg-kertas shadow-none"}`}>{t}</button>
          ))}
          <input aria-label="Jumlah dibayar" type="number" inputMode="numeric" className="input w-32 py-2 text-sm" value={f.dibayar || ""} placeholder="Rp lain" onChange={(e) => setF({ ...f, dibayar: Number(e.target.value) })} />
        </div>
        {f.dibayar > 0 && f.dibayar < total && <p className="mt-1 text-xs text-tinta/70">Sisa ditagih saat ambil: <b>{rupiah(total - f.dibayar)}</b></p>}
      </div>
      <div><label htmlFor="po-catatan" className="label">Catatan (opsional)</label><input id="po-catatan" className="input" maxLength={BATAS.pesanan.catatan} value={f.catatan} placeholder="mis. tidak pedas, diantar" onChange={(e) => setF({ ...f, catatan: e.target.value })} /></div>
      {err && <p role="alert" className="text-sm font-semibold text-cabai-600">{err}</p>}
      <button className="tombol w-full" disabled={proses}>{proses ? "Menyimpan..." : f.id ? "Simpan perubahan" : "Simpan pesanan"}</button>
      {hapus && (
        <div className="flex justify-between">
          {f.status === "baru" && <button type="button" onClick={async () => { const sb = await db(); const { error } = await sb.from("pesanan").update({ status: "batal", updated_at: new Date().toISOString() }).eq("id", f.id!); if (error) return setErr(pesanGalat(error)); selesai({ ...(f as Pesanan), status: "batal" }, false); }} className="min-h-11 text-sm font-bold text-tinta/70">Batalkan pesanan</button>}
          <button type="button" onClick={hapus} className="ml-auto flex min-h-11 items-center gap-1 text-sm font-bold text-cabai-600"><Trash2 size={15} />Hapus</button>
        </div>
      )}
    </form>
  );
}
