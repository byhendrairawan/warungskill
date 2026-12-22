"use client";
import { useKonfirmasi, useToast } from "@/components/Umpan";
import { AksiJudul, Kolom, Kosong, Kotak, Lencana, Tombol, kelasTombol } from "@/components/dasar";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { GagalMuat, LembarBawah, Memuat, NumInput, PerluMasuk } from "@/components/ui";
import { BAHAN } from "@/data/bahan";
import { ambil, db } from "@/lib/db";
import { BATAS } from "@/lib/batas";
import { pesanGalat } from "@/lib/galat";
import { AngkaMuat } from "@/components/AngkaMuat";
import { angka } from "@/lib/hitung";
import type { ItemHpp } from "@/lib/hpp";
import { kurangiSetelahMasak, levelStok, teksBelanjaStok, urutStok, type Level, type Stok } from "@/lib/stok";
import { linkWa } from "@/lib/wa";
import { Package, Plus, Minus, ChefHat, Share2, Trash2 } from "lucide-react";

const SATUAN = ["gram", "ml", "butir", "buah", "lembar", "pcs", "pak", "kg", "liter"];
const NADA: Record<Level, "bahaya" | "peringatan" | "sukses"> = { habis: "bahaya", menipis: "peringatan", aman: "sukses" };
const LABEL: Record<Level, string> = { habis: "Habis", menipis: "Menipis", aman: "Aman" };
/** Langkah tombol +/- menurut satuan */
const langkah = (s: string) => (s === "gram" || s === "ml" ? 100 : 1);

export default function HalamanStok() {
  const toast = useToast();
  const { user, siap } = useAuth();
  const [daftar, setDaftar] = useState<Stok[] | null>(null);
  const [belumAda, setBelumAda] = useState(false);
  const [galat, setGalat] = useState("");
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

  if (siap && !user) return <main><Header judul="Stok Bahan" /><TabJualan /><PerluMasuk pesan="Masuk untuk mencatat stok bahan" ikon={Package} manfaat={["Peringatan saat bahan hampir habis", "Stok berkurang otomatis setelah masak", "Daftar belanja langsung ke WA"]} /></main>;
  if (belumAda) return <main><Header judul="Stok Bahan" /><TabJualan /><div className="kartu p-5"><p className="font-semibold">Fitur ini sedang disiapkan</p><p className="mt-1 text-sm text-teks-2">Coba lagi beberapa saat lagi.</p></div></main>;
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
        toast(pesanGalat(error), { jenis: "galat" });
      }
    }, 700);
    tunda.current.set(s.id, { t, asal });
  };

  return (
    <main>
      <Header judul="Stok Bahan" kanan={<AksiJudul utama ikon={Plus} onClick={() => setForm({ satuan: "gram" })}>Tambah</AksiJudul>} />
      <TabJualan />

      {perlu.length > 0 && (
        <Kotak nada="peringatan" role="status" judul={`${perlu.length} bahan perlu dibeli`} aksi={<a href={linkWa("", teksBelanjaStok(daftar))} target="_blank" rel="noreferrer" className={kelasTombol({ varian: "kedua", ukuran: "sm", penuh: true })}><Share2 size={16} aria-hidden />Kirim daftar belanja ke WA</a>}>
          {perlu.slice(0, 4).map((s) => s.nama).join(", ")}{perlu.length > 4 ? ", …" : ""}
        </Kotak>
      )}

      {daftar.length > 0 && (
        <button type="button" onClick={() => setMasak(true)} className="kartu kartu-tekan mt-3 flex w-full items-center gap-3 p-3.5 text-left">
          <ChefHat size={22} className="shrink-0 text-brand-700" aria-hidden />
          <span className="flex-1"><span className="block font-bold">Habis masak? Kurangi stok</span><span className="block text-caption text-teks-2">Pilih hitungan HPP & berapa kali masak</span></span>
        </button>
      )}

      {daftar.length === 0 ? (
        <div className="mt-4"><Kosong ikon={Package} judul="Belum ada stok tercatat" teks="Catat bahan yang kamu simpan dan batas minimumnya. Begitu stok di bawah batas, app memberi peringatan." aksi={<Tombol ikon={Plus} onClick={() => setForm({ satuan: "gram" })}>Tambah bahan</Tombol>} /></div>
      ) : (
        <ul className="mt-4 space-y-2">
          {urut.map((s) => {
            const lv = levelStok(s);
            const st = langkah(s.satuan);
            return (
              <li key={s.id} className="kartu flex flex-wrap items-center justify-end gap-x-3 gap-y-2 p-3">
                <button type="button" onClick={() => setForm(s)} className="min-h-11 min-w-32 flex-1 text-left" aria-label={`Ubah ${s.nama}, ${LABEL[lv]}`}>
                  <span className="line-clamp-2 font-semibold leading-snug">{s.nama}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-caption text-teks-2">
                    <Lencana nada={NADA[lv]}>{LABEL[lv]}</Lencana>
                    {s.batas > 0 ? `batas ${angka(s.batas)} ${s.satuan}` : "tanpa batas"}
                  </span>
                </button>
                <div className="flex items-center gap-1">
                  <button type="button" aria-label={`Kurangi ${s.nama} ${st} ${s.satuan}`} onClick={() => ubahJumlah(s, s.jumlah - st)} className="grid size-11 place-items-center rounded-full bg-kertas active:scale-90"><Minus size={15} /></button>
                  <span className="w-20 text-center text-sm leading-tight"><b className="block"><AngkaMuat teks={angka(s.jumlah, 2)} maks={1} /></b><span className="text-caption text-teks-3">{s.satuan}</span></span>
                  <button type="button" aria-label={`Tambah ${s.nama} ${st} ${s.satuan}`} onClick={() => ubahJumlah(s, s.jumlah + st)} className="grid size-11 place-items-center rounded-full bg-brand-600 text-white active:scale-90"><Plus size={15} /></button>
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
              toast(hapus ? `${s.nama} dihapus dari stok` : `${s.nama} tersimpan`);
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
              toast(pesan);
              setMasak(false);
            }}
          />
        )}
      </LembarBawah>
    </main>
  );
}

function FormStok({ awal, selesai }: { awal: Partial<Stok>; selesai: (s: Stok, hapus?: boolean) => void }) {
  const konfirmasi = useKonfirmasi();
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
      <p className="-mt-1 text-caption text-teks-3">Pakai nama yang sama dengan di hitungan HPP supaya stok bisa berkurang otomatis setelah masak.</p>
      <div className="grid grid-cols-3 gap-2">
        <Kolom label="Jumlah"><NumInput className="input px-3" value={f.jumlah} onChange={(n) => setF({ ...f, jumlah: n })} /></Kolom>
        <div><label htmlFor="st-sat" className="label">Satuan</label><select id="st-sat" className="input px-2" value={f.satuan} onChange={(e) => setF({ ...f, satuan: e.target.value })}>{SATUAN.map((s) => <option key={s}>{s}</option>)}</select></div>
        <Kolom label="Batas min."><NumInput className="input px-3" value={f.batas} onChange={(n) => setF({ ...f, batas: n })} /></Kolom>
      </div>
      <p className="text-caption text-teks-3">Batas minimum: begitu stok sampai angka ini, bahan ditandai &quot;Menipis&quot;.</p>
      {err && <Kotak nada="bahaya">{err}</Kotak>}
      <Tombol type="submit" penuh memuat={proses}>{proses ? "Menyimpan..." : "Simpan"}</Tombol>
      {awal.id && (
        <Tombol varian="bahaya" ukuran="sm" penuh ikon={Trash2} onClick={async () => {
          if (!(await konfirmasi({ judul: `Hapus ${awal.nama} dari stok?`, aksi: "Hapus", bahaya: true }))) return;
          const { error } = await db().then((sb) => sb.from("stok_bahan").delete().eq("id", awal.id!)).catch((e: unknown) => ({ error: e }));
          if (error) return setErr(pesanGalat(error, "Gagal menghapus"));
          selesai(awal as Stok, true);
        }}>Hapus dari stok</Tombol>
      )}
    </form>
  );
}

function KurangiMasak({ stok, selesai }: { stok: Stok[]; selesai: (baru: Stok[], pesan: string) => void }) {
  const [hpp, setHpp] = useState<{ id: string; nama: string; items: ItemHpp[] }[] | null>(null);
  const [pilih, setPilih] = useState("");
  const [kali, setKali] = useState(1);
  const [err, setErr] = useState("");
  const [proses, setProses] = useState(false);
  useEffect(() => {
    ambil((sb) => sb.from("hpp").select("id,nama,items").order("updated_at", { ascending: false }))
      .then((d) => setHpp((d as typeof hpp) ?? []))
      .catch((e) => setErr(pesanGalat(e, "Gagal memuat hitungan HPP")));
  }, []);
  if (!hpp) return err ? <div className="mt-2"><Kotak nada="bahaya">{err}</Kotak></div> : <Memuat />;
  if (!hpp.length) return <p className="mt-2 text-sm text-teks-2">Belum ada hitungan HPP tersimpan. Simpan dulu hitungan menu di menu HPP.</p>;
  const h = hpp.find((x) => x.id === pilih);
  const hasil = h ? kurangiSetelahMasak(stok, h.items, kali) : null;
  const terapkan = async () => {
    if (!hasil?.perubahan.length || proses) return;
    setErr("");
    setProses(true);
    try {
      const sb = await db();
      for (const p of hasil.perubahan) {
        const { error } = await sb.from("stok_bahan").update({ jumlah: p.jadi, updated_at: new Date().toISOString() }).eq("id", p.id);
        if (error) throw error;
      }
    } catch (e) {
      setProses(false);
      return setErr(pesanGalat(e));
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
        <button type="button" aria-label="Kurangi" onClick={() => setKali((k) => Math.max(1, k - 1))} className="grid size-11 place-items-center rounded-full bg-kertas"><Minus size={15} /></button>
        <span className="w-8 text-center text-lg font-extrabold">{kali}</span>
        <button type="button" aria-label="Tambah" onClick={() => setKali((k) => k + 1)} className="grid size-11 place-items-center rounded-full bg-brand-600 text-white"><Plus size={15} /></button>
      </div>
      {hasil && (
        <div className="rounded-2xl bg-white p-3 ring-1 ring-garis">
          {hasil.perubahan.length ? (
            <ul className="divide-y divide-garis text-sm">
              {hasil.perubahan.map((p) => <li key={p.id} className="flex justify-between gap-3 py-1.5"><span className="min-w-0">{p.nama}</span><span className="shrink-0">{angka(p.dari, 2)} → <b>{angka(p.jadi, 2)}</b> {p.satuan}</span></li>)}
            </ul>
          ) : <p className="text-sm text-teks-2">Tidak ada bahan di stok yang cocok dengan hitungan ini.</p>}
          {hasil.tidakCocok.length > 0 && <p className="mt-2 text-caption text-teks-3">Tidak dikurangi (nama/satuan beda atau belum ada di stok): {hasil.tidakCocok.join(", ")}</p>}
        </div>
      )}
      {err && <Kotak nada="bahaya">{err}</Kotak>}
      <Tombol penuh disabled={!hasil?.perubahan.length} memuat={proses} onClick={terapkan}>Kurangi stok</Tombol>
    </div>
  );
}
