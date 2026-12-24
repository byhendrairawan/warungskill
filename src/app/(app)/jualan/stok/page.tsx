"use client";
import { useKonfirmasi, useToast } from "@/components/Umpan";
import { AksiJudul, Kolom, Kosong, Kotak, Lencana, RupiahInput, Tombol, kelasTombol } from "@/components/dasar";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { GagalMuat, LembarBawah, Memuat, NumInput, PerluMasuk } from "@/components/ui";
import { BAHAN } from "@/data/bahan";
import { idBaru } from "@/lib/antrean";
import { ambil, ambilSemua, db } from "@/lib/db";
import { BATAS } from "@/lib/batas";
import { pesanGalat } from "@/lib/galat";
import { AngkaMuat } from "@/components/AngkaMuat";
import { angka, rupiah } from "@/lib/hitung";
import { ingat, simpanIngatan } from "@/lib/ingat";
import { tglLokal } from "@/lib/menu";
import { faktorSatuan, pilihanSatuanBeli, satuanBeliOtomatis } from "@/lib/satuan";
import type { ItemHpp } from "@/lib/hpp";
import { bulatStok, kurangiSetelahMasak, langkahStok, levelStok, teksBelanjaStok, ubahStok, urutStok, type Level, type Stok } from "@/lib/stok";
import { linkWa } from "@/lib/wa";
import { Plus, Minus, Search, Share2, Trash2 } from "lucide-react";
import { IkonKeranjangPasar, IkonTopiKoki, IkonToples } from "@/components/ikon";

const SATUAN = ["gram", "ml", "butir", "buah", "lembar", "pcs", "pak", "kg", "liter"];
const NADA: Record<Level, "bahaya" | "peringatan" | "sukses"> = { habis: "bahaya", menipis: "peringatan", aman: "sukses" };
const LABEL: Record<Level, string> = { habis: "Habis", menipis: "Menipis", aman: "Aman" };

export default function HalamanStok() {
  const toast = useToast();
  const { user, siap } = useAuth();
  const [daftar, setDaftar] = useState<Stok[] | null>(() => ingat<Stok[]>(user?.id, "stok"));
  const [belumAda, setBelumAda] = useState(false);
  const [galat, setGalat] = useState("");
  const [form, setForm] = useState<Partial<Stok> | null>(null);
  const [masak, setMasak] = useState(false);
  const [belanja, setBelanja] = useState(false);
  const [cari, setCari] = useState("");
  const tunda = useRef(new Map<string, { t: ReturnType<typeof setTimeout>; asal: Stok; kirim: () => Promise<void> }>());

  const muat = useCallback(async () => {
    setGalat("");
    try {
      const data = await ambilSemua<Stok>((sb) => sb.from("stok_bahan").select("*").order("nama").order("id"));
      setDaftar(data.map((s) => ({ ...s, jumlah: Number(s.jumlah), batas: Number(s.batas) })));
    } catch (e) {
      if (tabelBelumAda(e as { code?: string })) return setBelumAda(true);
      setGalat(pesanGalat(e, "Gagal memuat stok"));
    }
  }, []);
  useEffect(() => {
    if (user) muat();
  }, [user, muat]);
  useEffect(() => {
    if (daftar) simpanIngatan(user?.id, "stok", daftar);
  }, [daftar, user]);

  /** Kirim sekarang semua perubahan +/- yang masih menunggu jeda */
  const kirimTertunda = useCallback(() => Promise.all([...tunda.current.values()].map((x) => { clearTimeout(x.t); return x.kirim(); })), []);
  // App ditutup atau pindah ke app lain sebelum jeda habis: simpan saat itu juga supaya hitungan tidak hilang
  useEffect(() => {
    const saatHilang = () => document.visibilityState === "hidden" && void kirimTertunda();
    document.addEventListener("visibilitychange", saatHilang);
    window.addEventListener("pagehide", kirimTertunda);
    return () => {
      document.removeEventListener("visibilitychange", saatHilang);
      window.removeEventListener("pagehide", kirimTertunda);
      void kirimTertunda();
    };
  }, [kirimTertunda]);

  if (siap && !user) return <main><Header judul="Stok Bahan" /><TabJualan /><PerluMasuk pesan="Masuk untuk mencatat stok bahan" ikon={IkonToples} manfaat={["Peringatan saat bahan hampir habis", "Stok berkurang otomatis setelah masak", "Daftar belanja langsung ke WA"]} /></main>;
  if (belumAda) return <main><Header judul="Stok Bahan" /><TabJualan /><div className="kartu p-5"><p className="font-semibold">Fitur ini sedang disiapkan</p><p className="mt-1 text-sm text-teks-2">Coba lagi beberapa saat lagi.</p></div></main>;
  if (galat && !daftar) return <main><Header judul="Stok Bahan" /><TabJualan /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!daftar) return <main><Header judul="Stok Bahan" /><TabJualan /><Memuat /></main>;

  const urut = urutStok(daftar);
  const perlu = urut.filter((s) => levelStok(s) !== "aman");

  // Ketukan +/- beruntun langsung tampil, tapi baru disimpan 0,7 detik setelah ketukan terakhir:
  // lebih hemat kuota & urutan simpan tidak bisa tertukar (angka akhir selalu benar).
  const ubahJumlah = (s: Stok, jumlah: number) => {
    const j = bulatStok(jumlah);
    const asal = tunda.current.get(s.id)?.asal ?? s;
    clearTimeout(tunda.current.get(s.id)?.t);
    setDaftar((d) => d!.map((x) => (x.id === s.id ? { ...x, jumlah: j } : x)));
    const kirim = async () => {
      tunda.current.delete(s.id);
      if (j === asal.jumlah) return;
      try {
        const jadi = await ubahStok(await db(), s.id, asal.jumlah, j - asal.jumlah);
        // Bisa berbeda dari yang tampil bila HP lain juga mengubahnya
        if (jadi !== j && !tunda.current.has(s.id)) setDaftar((d) => d!.map((x) => (x.id === s.id ? { ...x, jumlah: jadi } : x)));
      } catch (e) {
        setDaftar((d) => d!.map((x) => (x.id === s.id ? { ...x, jumlah: asal.jumlah } : x)));
        toast(pesanGalat(e), { jenis: "galat" });
        if (!tunda.current.size) muat(); // jawabannya mungkin hilang di jalan: pakai angka server, jangan menebak
      }
    };
    tunda.current.set(s.id, { t: setTimeout(kirim, 700), asal, kirim });
  };
  // Lembar menghitung dari stok yang tampil, jadi ketukan +/- yang masih menunggu disimpan dulu
  const bukaLembar = async (f: () => void) => {
    await kirimTertunda();
    f();
  };
  const kata = cari.trim().toLowerCase();
  const tampil = kata ? urut.filter((s) => s.nama.toLowerCase().includes(kata)) : urut;
  const gabung = (baru: Stok[]) => setDaftar((d) => d!.map((x) => baru.find((b) => b.id === x.id) ?? x));

  return (
    <main>
      <Header judul="Stok Bahan" kanan={<AksiJudul utama ikon={Plus} onClick={() => setForm({ satuan: "gram" })}>Tambah</AksiJudul>} />
      <TabJualan />

      <div className={daftar.length ? "lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-6" : ""}>
      <div className="lg:sticky lg:top-6 lg:order-2">
      {perlu.length > 0 && (
        <Kotak nada="peringatan" role="status" judul={`${perlu.length} bahan perlu dibeli`} aksi={<a href={linkWa("", teksBelanjaStok(daftar))} target="_blank" rel="noreferrer" className={kelasTombol({ varian: "kedua", ukuran: "sm", penuh: true })}><Share2 size={16} aria-hidden />Kirim daftar belanja ke WA</a>}>
          {perlu.slice(0, 4).map((s) => s.nama).join(", ")}{perlu.length > 4 ? ", …" : ""}
        </Kotak>
      )}

      {daftar.length > 0 && (
        <div className={`kartu divide-y divide-garis overflow-hidden ${perlu.length ? "mt-3" : ""}`}>
          <button type="button" onClick={() => bukaLembar(() => setBelanja(true))} className="flex w-full items-center gap-3 p-3.5 text-left active:bg-kertas">
            <IkonKeranjangPasar size={22} className="shrink-0 text-brand-700" aria-hidden />
            <span className="flex-1"><span className="block font-bold">Habis belanja? Tambah stok</span><span className="block text-caption text-teks-2">Uang belanja bisa sekalian dicatat</span></span>
          </button>
          <button type="button" onClick={() => bukaLembar(() => setMasak(true))} className="flex w-full items-center gap-3 p-3.5 text-left active:bg-kertas">
            <IkonTopiKoki size={22} className="shrink-0 text-brand-700" aria-hidden />
            <span className="flex-1"><span className="block font-bold">Habis masak? Kurangi stok</span><span className="block text-caption text-teks-2">Pilih hitungan HPP dan berapa kali masak</span></span>
          </button>
        </div>
      )}
      </div>

      <div className="min-w-0">
      {daftar.length === 0 ? (
        <div className="mt-4"><Kosong ikon={IkonToples} judul="Belum ada stok tercatat" teks="Catat bahan yang kamu simpan dan batas minimumnya. Begitu stok di bawah batas, app memberi peringatan." aksi={<Tombol ikon={Plus} onClick={() => setForm({ satuan: "gram" })}>Tambah bahan</Tombol>} /></div>
      ) : (
        <>
        {daftar.length > 6 && (
          <label className="relative mt-4 block lg:mt-0">
            <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-teks-3" />
            <input type="search" aria-label="Cari bahan" className="input rounded-full pl-10" placeholder="Cari bahan" value={cari} onChange={(e) => setCari(e.target.value)} />
          </label>
        )}
        {tampil.length === 0 && <p className="mt-4 text-center text-sm text-teks-2">Tidak ada bahan bernama &quot;{cari}&quot;. <button type="button" className="min-h-11 font-bold text-brand-700 underline" onClick={() => setCari("")}>Hapus pencarian</button></p>}
        <ul className={`mt-4 space-y-2 ${daftar.length > 6 ? "lg:mt-3" : "lg:mt-0"}`}>
          {tampil.map((s) => {
            const lv = levelStok(s);
            const st = langkahStok(s.satuan);
            return (
              <li key={s.id} className="kartu p-3">
                <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
                <button type="button" onClick={() => bukaLembar(() => setForm(s))} className="min-h-11 min-w-32 flex-1 text-left" aria-label={`Ubah ${s.nama}, ${LABEL[lv]}`}>
                  <span className="line-clamp-2 font-semibold leading-snug">{s.nama}</span>
                  <span className="mt-1 block"><Lencana nada={NADA[lv]}>{LABEL[lv]}</Lencana></span>
                </button>
                <div className="flex items-center gap-1">
                  <button type="button" aria-label={`Kurangi ${s.nama} ${angka(st, 1)} ${s.satuan}`} onClick={() => ubahJumlah(s, s.jumlah - st)} className="grid size-11 place-items-center rounded-full bg-kertas active:scale-90"><Minus size={15} /></button>
                  <span className="w-20 text-center text-sm leading-tight"><b className="block"><AngkaMuat teks={angka(s.jumlah, 2)} maks={1} /></b><span className="text-caption text-teks-3">{s.satuan}</span></span>
                  <button type="button" aria-label={`Tambah ${s.nama} ${angka(st, 1)} ${s.satuan}`} onClick={() => ubahJumlah(s, s.jumlah + st)} className="grid size-11 place-items-center rounded-full bg-brand-600 text-white active:scale-90"><Plus size={15} /></button>
                </div>
                </div>
                {s.batas > 0 && <div className="mt-2.5 flex items-center gap-3"><BilahStok s={s} lv={lv} /><span className="shrink-0 text-caption text-teks-2">Batas {angka(s.batas, 2)} {s.satuan}</span></div>}
              </li>
            );
          })}
        </ul>
        </>
      )}
      </div>
      </div>

      <LembarBawah buka={!!form} tutup={() => setForm(null)} judul={form?.id ? "Ubah stok" : "Tambah bahan"}>
        {form && (
          <FormStok
            key={form.id ?? "baru"}
            awal={form}
            ada={daftar}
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
            tersimpan={(x) => gabung([x])}
            selesai={(baru, pesan) => {
              gabung(baru);
              toast(pesan);
              setMasak(false);
            }}
          />
        )}
      </LembarBawah>

      <LembarBawah buka={belanja} tutup={() => setBelanja(false)} judul="Tambah stok dari belanja">
        {belanja && <CatatBelanja stok={urut} tersimpan={(x) => gabung([x])} selesai={(pesan) => { toast(pesan); setBelanja(false); }} />}
      </LembarBawah>
    </main>
  );
}

const WARNA_BILAH: Record<Level, string> = { habis: "bg-bahaya", menipis: "bg-kunyit-400", aman: "bg-sukses" };

/** Isi stok dibanding batas minimum. Garis tegak = batasnya, jadi terlihat berapa jauh lagi sebelum harus belanja. */
function BilahStok({ s, lv }: { s: Stok; lv: Level }) {
  return (
    <span aria-hidden className="relative block h-1.5 min-w-0 flex-1 rounded-full bg-kertas">
      <span className={`block h-full origin-left rounded-full transition-transform duration-300 ${WARNA_BILAH[lv]}`} style={{ transform: `scaleX(${Math.min(1, s.jumlah / (s.batas * 3))})` }} />
      <span className="absolute -top-0.5 left-1/3 h-2.5 w-0.5 rounded-full bg-teks-3" />
    </span>
  );
}

/** Setelah belanja: tambah stok beberapa bahan sekaligus, dan bila diisi, uangnya masuk Pengeluaran (kategori Bahan baku). */
function CatatBelanja({ stok, tersimpan, selesai }: { stok: Stok[]; tersimpan: (s: Stok) => void; selesai: (pesan: string) => void }) {
  const [daftar] = useState(stok); // urutan & jumlah awal dibekukan supaya baris tidak lompat saat disimpan
  const [isi, setIsi] = useState<Record<string, { n: number; satuan: string }>>({});
  const [uang, setUang] = useState(0);
  const [err, setErr] = useState("");
  const [proses, setProses] = useState(false);
  // Bila gagal di tengah jalan, "Simpan" berikutnya melanjutkan, tidak menambah dua kali
  const sudah = useRef({ bahan: new Set<string>(), dicoba: new Set<string>(), uang: false, idUang: "" });
  const satuanDari = (s: Stok) => isi[s.id]?.satuan ?? satuanBeliOtomatis(s.satuan, 1000) ?? s.satuan;
  const dibeli = daftar.filter((s) => (isi[s.id]?.n ?? 0) > 0);

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proses) return;
    if (!dibeli.length) return setErr("Isi jumlah yang dibeli minimal satu bahan.");
    setErr("");
    setProses(true);
    try {
      const sb = await db();
      for (const s of dibeli) {
        if (sudah.current.bahan.has(s.id)) continue;
        const ulang = sudah.current.dicoba.has(s.id);
        sudah.current.dicoba.add(s.id);
        const jumlah = await ubahStok(sb, s.id, s.jumlah, isi[s.id].n * faktorSatuan(s.satuan, satuanDari(s)), ulang);
        sudah.current.bahan.add(s.id);
        tersimpan({ ...s, jumlah });
      }
      if (uang > 0 && !sudah.current.uang) {
        sudah.current.idUang ||= idBaru();
        const { error } = await sb.from("pengeluaran").upsert({ id: sudah.current.idUang, tanggal: tglLokal(), kategori: "bahan", jumlah: Math.round(uang), keterangan: `Belanja ${dibeli.map((s) => s.nama).join(", ")}`.slice(0, 120) });
        if (error) throw error;
        sudah.current.uang = true;
      }
      selesai(`Stok ${dibeli.length} bahan ditambah${uang > 0 ? `, ${rupiah(uang)} masuk Pengeluaran` : ""}`);
    } catch (e) {
      setErr(`${pesanGalat(e)}${sudah.current.bahan.size ? " Bahan yang sudah tersimpan tidak akan ditambah dua kali." : ""}`);
      setProses(false);
    }
  };

  return (
    <form onSubmit={simpan} className="mt-1 space-y-3">
      <p className="text-sm text-teks-2">Isi hanya bahan yang baru dibeli.</p>
      <ul className="divide-y divide-garis">
        {daftar.map((s) => {
          const lv = levelStok(s);
          const terkunci = sudah.current.dicoba.has(s.id);
          return (
            <li key={s.id} className="flex items-center gap-2 py-2">
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-semibold leading-snug">{s.nama}</span>
                <span className={`text-caption ${lv === "aman" ? "text-teks-3" : "font-semibold text-bahaya"}`}>sisa {angka(s.jumlah, 2)} {s.satuan}</span>
              </span>
              <span className="flex shrink-0">
                <NumInput label={`Jumlah beli ${s.nama}`} disabled={terkunci} className="input w-20 rounded-r-none px-2 py-2 text-center" placeholder="0" value={isi[s.id]?.n ?? 0} onChange={(n) => setIsi((x) => ({ ...x, [s.id]: { n, satuan: satuanDari(s) } }))} />
                <select aria-label={`Satuan beli ${s.nama}`} disabled={terkunci} className="w-[4.5rem] rounded-r-2xl border border-l-0 border-garis bg-white px-1 text-caption" value={satuanDari(s)} onChange={(e) => setIsi((x) => ({ ...x, [s.id]: { n: x[s.id]?.n ?? 0, satuan: e.target.value } }))}>
                  {[...new Set([s.satuan, ...pilihanSatuanBeli(s.satuan)])].map((u) => <option key={u}>{u}</option>)}
                </select>
              </span>
            </li>
          );
        })}
      </ul>
      <Kolom label="Total uang belanja (opsional)" bantuan="Bila diisi, langsung tercatat di Pengeluaran sebagai Bahan baku."><RupiahInput value={uang} onChange={setUang} /></Kolom>
      {err && <Kotak nada="bahaya">{err}</Kotak>}
      <Tombol type="submit" penuh memuat={proses}>{proses ? "Menyimpan..." : dibeli.length ? `Tambah stok ${dibeli.length} bahan` : "Tambah stok"}</Tombol>
    </form>
  );
}

function FormStok({ awal, ada, selesai }: { awal: Partial<Stok>; ada: Stok[]; selesai: (s: Stok, hapus?: boolean) => void }) {
  const konfirmasi = useKonfirmasi();
  const [idCalon] = useState(idBaru); // tetap sama saat dicoba ulang, jadi bahan tidak tersimpan dua kali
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
    const kembar = ada.find((x) => x.id !== awal.id && x.nama.trim().toLowerCase() === f.nama.trim().toLowerCase());
    if (kembar) return setErr(`${kembar.nama} sudah ada di stok. Ubah jumlahnya di daftar, supaya tidak tercatat dua kali.`);
    const row = { nama: f.nama.trim(), satuan: f.satuan, batas: Math.max(0, f.batas || 0), updated_at: new Date().toISOString() };
    const jumlah = Math.max(0, f.jumlah || 0);
    setProses(true);
    try {
      const sb = await db();
      // Jumlah yang tidak disentuh tidak dikirim, supaya hitungan dari HP lain tidak tertimpa
      const { data, error } = awal.id ? await sb.from("stok_bahan").update(f.jumlah === awal.jumlah ? row : { ...row, jumlah }).eq("id", awal.id).select("*").single() : await sb.from("stok_bahan").upsert({ ...row, jumlah, id: idCalon }).select("*").single();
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
        <Kolom label="Batas"><NumInput className="input px-3" value={f.batas} onChange={(n) => setF({ ...f, batas: n })} /></Kolom>
      </div>
      <p className="text-caption text-teks-3">Begitu stok sampai angka Batas, bahan ditandai &quot;Menipis&quot; supaya kamu ingat belanja.</p>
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

function KurangiMasak({ stok, tersimpan, selesai }: { stok: Stok[]; tersimpan: (s: Stok) => void; selesai: (baru: Stok[], pesan: string) => void }) {
  const [hpp, setHpp] = useState<{ id: string; nama: string; items: ItemHpp[] }[] | null>(null);
  const [pilih, setPilih] = useState("");
  const [kali, setKali] = useState(1);
  const beres = useRef(new Map<string, number>());
  const dicoba = useRef(new Set<string>());
  // Gagal di tengah jalan: pilihan dikunci supaya percobaan ulang melanjutkan hitungan yang sama
  const [terkunci, setTerkunci] = useState(false);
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
        if (beres.current.has(p.id)) continue; // sudah tersimpan sebelum gagal di tengah jalan
        const ulang = dicoba.current.has(p.id);
        dicoba.current.add(p.id);
        beres.current.set(p.id, await ubahStok(sb, p.id, p.dari, -p.keluar, ulang));
        tersimpan({ ...stok.find((s) => s.id === p.id)!, jumlah: beres.current.get(p.id)! });
      }
    } catch (e) {
      setProses(false);
      setTerkunci(dicoba.current.size > 0);
      return setErr(`${pesanGalat(e)}${beres.current.size ? " Bahan yang sudah tersimpan tidak akan dikurangi dua kali." : ""}`);
    }
    selesai(hasil.perubahan.map((p) => ({ ...stok.find((s) => s.id === p.id)!, jumlah: beres.current.get(p.id) ?? p.jadi })), `Stok ${hasil.perubahan.length} bahan dikurangi untuk ${kali}x masak ${h!.nama}.`);
  };
  return (
    <div className="mt-2 space-y-3">
      <div><label htmlFor="km-hpp" className="label">Menu yang dimasak</label>
        <select id="km-hpp" className="input" disabled={terkunci} value={pilih} onChange={(e) => setPilih(e.target.value)}>
          <option value="">Pilih hitungan HPP…</option>
          {hpp.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
        </select>
      </div>
      <div className="flex items-center gap-2">
        <span className="label mb-0 flex-1">Berapa kali masak?</span>
        <button type="button" aria-label="Kurangi" disabled={terkunci} onClick={() => setKali((k) => Math.max(1, k - 1))} className="grid size-11 place-items-center rounded-full bg-kertas"><Minus size={15} /></button>
        <span className="w-8 text-center text-lg font-extrabold">{kali}</span>
        <button type="button" aria-label="Tambah" disabled={terkunci} onClick={() => setKali((k) => k + 1)} className="grid size-11 place-items-center rounded-full bg-brand-600 text-white"><Plus size={15} /></button>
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
