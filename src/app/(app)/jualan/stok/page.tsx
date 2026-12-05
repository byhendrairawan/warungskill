"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { GagalMuat, LembarBawah, Memuat, PerluMasuk } from "@/components/ui";
import { BAHAN } from "@/data/bahan";
import { ambil, db } from "@/lib/db";
import { BATAS } from "@/lib/batas";
import { pesanGalat } from "@/lib/galat";
import { angka } from "@/lib/hitung";
import type { ItemHpp } from "@/lib/hpp";
import { kurangiSetelahMasak, levelStok, teksBelanjaStok, urutStok, type Level, type Stok } from "@/lib/stok";
import { linkWa } from "@/lib/wa";
import { Package, Plus, Minus, AlertTriangle, ChefHat, Share2, Trash2 } from "lucide-react";

const SATUAN = ["gram", "ml", "butir", "buah", "lembar", "pcs", "pak", "kg", "liter"];
const WARNA: Record<Level, string> = { habis: "bg-cabai-500 text-white", menipis: "bg-kunyit-400 text-tinta", aman: "bg-untung-50 text-untung" };
const LABEL: Record<Level, string> = { habis: "Habis", menipis: "Menipis", aman: "Aman" };
/** Langkah tombol +/- menurut satuan */
const langkah = (s: string) => (s === "gram" || s === "ml" ? 100 : 1);

export default function HalamanStok() {
  const { user, siap } = useAuth();
  const [daftar, setDaftar] = useState<Stok[] | null>(null);
  const [belumAda, setBelumAda] = useState(false);
  const [galat, setGalat] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState<Partial<Stok> | null>(null);
  const [masak, setMasak] = useState(false);
  const tunda = useRef(new Map<string, { t: ReturnType<typeof setTimeout>; asal: Stok }>());

  const muat = useCallback(async () => {
    setGalat("");
    try {
      const sb = await db();
      const { data, error } = await sb.from("stok_bahan").select("*").order("nama").limit(1000);
      if (error) {
        if (tabelBelumAda(error)) return setBelumAda(true);
        throw error;
      }
      setDaftar((data as Stok[]).map((s) => ({ ...s, jumlah: Number(s.jumlah), batas: Number(s.batas) })));
    } catch (e) {
      setGalat(pesanGalat(e, "Gagal memuat stok"));
    }
  }, []);
  useEffect(() => {
    if (user) muat();
  }, [user, muat]);

  if (siap && !user) return <main><Header judul="Stok Bahan" /><TabJualan /><PerluMasuk pesan="Daftar gratis untuk mencatat stok bahan" ikon={Package} manfaat={["Peringatan saat bahan hampir habis", "Stok berkurang otomatis setelah masak", "Daftar belanja langsung ke WA"]} /></main>;
  if (belumAda) return <main><Header judul="Stok Bahan" /><TabJualan /><div className="kartu p-5"><p className="font-semibold">Fitur ini sedang disiapkan</p><p className="mt-1 text-sm text-tinta/70">Coba lagi beberapa saat lagi.</p></div></main>;
  if (galat && !daftar) return <main><Header judul="Stok Bahan" /><TabJualan /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!daftar) return <main><Header judul="Stok Bahan" /><TabJualan /><Memuat /></main>;

  const urut = urutStok(daftar);
  const perlu = urut.filter((s) => levelStok(s) !== "aman");

  // Ketukan +/- beruntun langsung tampil, tapi baru disimpan 0,7 detik setelah ketukan terakhir:
  // lebih hemat kuota & urutan simpan tidak bisa tertukar (angka akhir selalu benar).
  const ubahJumlah = (s: Stok, jumlah: number) => {
    const j = Math.max(0, Math.round(jumlah * 100) / 100);
    const asal = tunda.current.get(s.id)?.asal ?? s;
    clearTimeout(tunda.current.get(s.id)?.t);
    setDaftar((d) => d!.map((x) => (x.id === s.id ? { ...x, jumlah: j } : x)));
    const t = setTimeout(async () => {
      tunda.current.delete(s.id);
      const { error } = await db()
        .then((sb) => sb.from("stok_bahan").update({ jumlah: j, updated_at: new Date().toISOString() }).eq("id", s.id))
        .catch((e: unknown) => ({ error: e }));
      if (error) {
        setDaftar((d) => d!.map((x) => (x.id === s.id ? asal : x)));
        setStatus(pesanGalat(error));
      }
    }, 700);
    tunda.current.set(s.id, { t, asal });
  };

  return (
    <main>
      <Header judul="Stok Bahan" kanan={<button onClick={() => setForm({ satuan: "gram" })} className="flex min-h-11 items-center gap-1.5 rounded-full bg-brand-600 px-4 text-sm font-bold text-white shadow-lembut active:scale-95"><Plus size={16} />Tambah</button>} />
      <TabJualan />

      {perlu.length > 0 && (
        <section role="alert" className="rounded-2xl bg-kunyit-100 p-4">
          <p className="flex items-center gap-2 font-extrabold"><AlertTriangle size={18} aria-hidden />{perlu.length} bahan perlu dibeli</p>
          <p className="mt-0.5 text-sm text-tinta/80">{perlu.slice(0, 4).map((s) => s.nama).join(", ")}{perlu.length > 4 ? ", …" : ""}</p>
          <a href={linkWa("", teksBelanjaStok(daftar))} target="_blank" rel="noreferrer" className="tombol-2 mt-3 min-h-11 w-full text-sm"><Share2 size={16} />Kirim daftar belanja ke WA</a>
        </section>
      )}

      {daftar.length > 0 && (
        <button type="button" onClick={() => setMasak(true)} className="kartu kartu-tekan mt-3 flex w-full items-center gap-3 p-3.5 text-left">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><ChefHat size={20} aria-hidden /></span>
          <span className="flex-1"><span className="block font-bold">Habis masak? Kurangi stok</span><span className="block text-xs text-tinta/70">Pilih hitungan HPP & berapa kali masak</span></span>
        </button>
      )}

      {status && <p role="status" className="mt-3 text-center text-sm font-semibold text-tinta/80">{status}</p>}

      {daftar.length === 0 ? (
        <div className="kartu mt-4 p-5 text-center">
          <p className="font-semibold">Belum ada stok tercatat</p>
          <p className="mt-1 text-sm text-tinta/70">Catat bahan yang kamu simpan dan batas minimumnya. Begitu stok di bawah batas, app memberi peringatan.</p>
          <button className="tombol mt-3" onClick={() => setForm({ satuan: "gram" })}><Plus size={18} />Tambah bahan</button>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {urut.map((s) => {
            const lv = levelStok(s);
            const st = langkah(s.satuan);
            return (
              <li key={s.id} className="kartu flex items-center gap-3 p-3">
                <button type="button" onClick={() => setForm(s)} className="min-w-0 flex-1 text-left" aria-label={`Ubah ${s.nama}`}>
                  <span className="block truncate font-semibold">{s.nama}</span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-xs text-tinta/70">
                    <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${WARNA[lv]}`}>{LABEL[lv]}</span>
                    {s.batas > 0 ? `batas ${angka(s.batas)} ${s.satuan}` : "tanpa batas"}
                  </span>
                </button>
                <div className="flex items-center gap-1">
                  <button type="button" aria-label={`Kurangi ${s.nama} ${st} ${s.satuan}`} onClick={() => ubahJumlah(s, s.jumlah - st)} className="grid size-10 place-items-center rounded-full bg-kertas active:scale-90"><Minus size={15} /></button>
                  <span className="w-20 text-center text-sm leading-tight"><b className="block text-base">{angka(s.jumlah, 2)}</b><span className="text-[11px] text-tinta/65">{s.satuan}</span></span>
                  <button type="button" aria-label={`Tambah ${s.nama} ${st} ${s.satuan}`} onClick={() => ubahJumlah(s, s.jumlah + st)} className="grid size-10 place-items-center rounded-full bg-brand-600 text-white active:scale-90"><Plus size={15} /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <LembarBawah buka={!!form} tutup={() => setForm(null)} judul={form?.id ? "Ubah stok" : "Tambah bahan"}>
        {form && (
          <FormStok
            key={form.id ?? "baru"}
            awal={form}
            selesai={(s, hapus) => {
              setDaftar((d) => (hapus ? d!.filter((x) => x.id !== s.id) : d!.some((x) => x.id === s.id) ? d!.map((x) => (x.id === s.id ? s : x)) : [...d!, s]));
              setForm(null);
            }}
          />
        )}
      </LembarBawah>

      <LembarBawah buka={masak} tutup={() => setMasak(false)} judul="Kurangi stok setelah masak">
        {masak && (
          <KurangiMasak
            stok={daftar}
            selesai={(baru, pesan) => {
              setDaftar((d) => d!.map((x) => baru.find((b) => b.id === x.id) ?? x));
              setStatus(pesan);
              setMasak(false);
            }}
          />
        )}
      </LembarBawah>
    </main>
  );
}

function FormStok({ awal, selesai }: { awal: Partial<Stok>; selesai: (s: Stok, hapus?: boolean) => void }) {
  const [f, setF] = useState({ nama: awal.nama ?? "", satuan: awal.satuan ?? "gram", jumlah: awal.jumlah ?? 0, batas: awal.batas ?? 0 });
  const [err, setErr] = useState("");
  const [proses, setProses] = useState(false);
  const pilihNama = (nama: string) => {
    const b = BAHAN.find((x) => x.nama.toLowerCase() === nama.toLowerCase());
    setF({ ...f, nama, satuan: b && !awal.id ? b.satuan : f.satuan, batas: b && !awal.id && !f.batas ? b.isiBeli : f.batas });
  };
  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proses) return;
    if (!f.nama.trim()) return setErr("Isi nama bahan.");
    const row = { nama: f.nama.trim(), satuan: f.satuan, jumlah: Math.max(0, f.jumlah || 0), batas: Math.max(0, f.batas || 0), updated_at: new Date().toISOString() };
    setProses(true);
    try {
      const sb = await db();
      const { data, error } = awal.id ? await sb.from("stok_bahan").update(row).eq("id", awal.id).select("*").single() : await sb.from("stok_bahan").insert(row).select("*").single();
      if (error) throw error;
      selesai({ ...(data as Stok), jumlah: Number(data.jumlah), batas: Number(data.batas) });
    } catch (e) {
      setErr(pesanGalat(e));
    } finally {
      setProses(false);
    }
  };
  return (
    <form onSubmit={simpan} className="mt-2 space-y-3">
      <datalist id="katalog-stok">{BAHAN.map((b) => <option key={b.key} value={b.nama} />)}</datalist>
      <div><label htmlFor="st-nama" className="label">Nama bahan</label><input id="st-nama" list="katalog-stok" className="input" maxLength={BATAS.stok.nama} value={f.nama} onChange={(e) => pilihNama(e.target.value)} autoComplete="off" /></div>
      <p className="-mt-1 text-xs text-tinta/65">Pakai nama yang sama dengan di hitungan HPP supaya stok bisa berkurang otomatis setelah masak.</p>
      <div className="grid grid-cols-3 gap-2">
        <div><label htmlFor="st-jml" className="label">Jumlah</label><input id="st-jml" type="number" inputMode="decimal" className="input px-3" value={f.jumlah || ""} onChange={(e) => setF({ ...f, jumlah: Number(e.target.value) })} /></div>
        <div><label htmlFor="st-sat" className="label">Satuan</label><select id="st-sat" className="input px-2" value={f.satuan} onChange={(e) => setF({ ...f, satuan: e.target.value })}>{SATUAN.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label htmlFor="st-batas" className="label">Batas min.</label><input id="st-batas" type="number" inputMode="decimal" className="input px-3" value={f.batas || ""} onChange={(e) => setF({ ...f, batas: Number(e.target.value) })} /></div>
      </div>
      <p className="text-xs text-tinta/65">Batas minimum: begitu stok sampai angka ini, bahan ditandai &quot;Menipis&quot;.</p>
      {err && <p role="alert" className="text-sm font-semibold text-cabai-600">{err}</p>}
      <button className="tombol w-full" disabled={proses}>{proses ? "Menyimpan..." : "Simpan"}</button>
      {awal.id && (
        <button type="button" className="flex min-h-11 w-full items-center justify-center gap-1 text-sm font-bold text-cabai-600" onClick={async () => {
          if (!confirm(`Hapus ${awal.nama} dari stok?`)) return;
          const { error } = await (await db()).from("stok_bahan").delete().eq("id", awal.id!);
          if (error) return setErr(pesanGalat(error, "Gagal menghapus"));
          selesai(awal as Stok, true);
        }}><Trash2 size={15} />Hapus</button>
      )}
    </form>
  );
}

function KurangiMasak({ stok, selesai }: { stok: Stok[]; selesai: (baru: Stok[], pesan: string) => void }) {
  const [hpp, setHpp] = useState<{ id: string; nama: string; items: ItemHpp[] }[] | null>(null);
  const [pilih, setPilih] = useState("");
  const [kali, setKali] = useState(1);
  const [err, setErr] = useState("");
  useEffect(() => {
    ambil((sb) => sb.from("hpp").select("id,nama,items").order("updated_at", { ascending: false }))
      .then((d) => setHpp((d as typeof hpp) ?? []))
      .catch((e) => setErr(pesanGalat(e, "Gagal memuat hitungan HPP")));
  }, []);
  if (!hpp) return err ? <p className="mt-2 text-sm text-cabai-600">{err}</p> : <Memuat />;
  if (!hpp.length) return <p className="mt-2 text-sm text-tinta/70">Belum ada hitungan HPP tersimpan. Simpan dulu hitungan menu di menu HPP.</p>;
  const h = hpp.find((x) => x.id === pilih);
  const hasil = h ? kurangiSetelahMasak(stok, h.items, kali) : null;
  const terapkan = async () => {
    if (!hasil?.perubahan.length) return;
    const sb = await db();
    for (const p of hasil.perubahan) {
      const { error } = await sb.from("stok_bahan").update({ jumlah: p.jadi, updated_at: new Date().toISOString() }).eq("id", p.id);
      if (error) return setErr(pesanGalat(error));
    }
    selesai(hasil.perubahan.map((p) => ({ ...stok.find((s) => s.id === p.id)!, jumlah: p.jadi })), `Stok ${hasil.perubahan.length} bahan dikurangi untuk ${kali}x masak ${h!.nama}.`);
  };
  return (
    <div className="mt-2 space-y-3">
      <div><label htmlFor="km-hpp" className="label">Menu yang dimasak</label>
        <select id="km-hpp" className="input" value={pilih} onChange={(e) => setPilih(e.target.value)}>
          <option value="">Pilih hitungan HPP…</option>
          {hpp.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
        </select>
      </div>
      <div className="flex items-center gap-2">
        <span className="label mb-0 flex-1">Berapa kali masak?</span>
        <button type="button" aria-label="Kurangi" onClick={() => setKali((k) => Math.max(1, k - 1))} className="grid size-10 place-items-center rounded-full bg-kertas"><Minus size={15} /></button>
        <span className="w-8 text-center text-lg font-extrabold">{kali}</span>
        <button type="button" aria-label="Tambah" onClick={() => setKali((k) => k + 1)} className="grid size-10 place-items-center rounded-full bg-brand-600 text-white"><Plus size={15} /></button>
      </div>
      {hasil && (
        <div className="rounded-2xl bg-white p-3 shadow-lembut">
          {hasil.perubahan.length ? (
            <ul className="divide-y divide-garis text-sm">
              {hasil.perubahan.map((p) => <li key={p.id} className="flex justify-between py-1.5"><span>{p.nama}</span><span>{angka(p.dari, 2)} → <b>{angka(p.jadi, 2)}</b> {p.satuan}</span></li>)}
            </ul>
          ) : <p className="text-sm text-tinta/70">Tidak ada bahan di stok yang cocok dengan hitungan ini.</p>}
          {hasil.tidakCocok.length > 0 && <p className="mt-2 text-xs text-tinta/65">Tidak dikurangi (nama/satuan beda atau belum ada di stok): {hasil.tidakCocok.join(", ")}</p>}
        </div>
      )}
      {err && <p role="alert" className="text-sm font-semibold text-cabai-600">{err}</p>}
      <button type="button" className="tombol w-full" disabled={!hasil?.perubahan.length} onClick={terapkan}>Kurangi stok</button>
    </div>
  );
}
