"use client";
import { Kotak, Tombol } from "@/components/dasar";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { BAHAN } from "@/data/bahan";
import { rupiah } from "@/lib/hitung";
import { ambil } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import type { ItemHpp } from "@/lib/hpp";
import { Search, RotateCcw, Check, MapPin, ChevronRight } from "lucide-react";
import { IkonStruk } from "@/components/ikon";
import { LembarBawah, NumInput } from "@/components/ui";
import { WILAYAH, faktorWilayah, hargaWilayah, tebakWilayah } from "@/lib/wilayah";
import { cocokkanStruk, type CocokStruk } from "@/lib/struk";

export default function HargaBahan() {
  const { harga, hargaSendiri, setHarga, resetHarga, user, wilayah, setWilayah, profil } = useAuth();
  const [lembarWilayah, setLembarWilayah] = useState(false);
  const [lembarStruk, setLembarStruk] = useState(false);
  const faktor = faktorWilayah(wilayah);
  const w = WILAYAH.find((x) => x.k === (wilayah ?? "jawa"))!;
  const saranWilayah = !wilayah ? tebakWilayah(profil?.kota) : null;
  const [q, setQ] = useState("");
  const [baru, setBaru] = useState<string | null>(null);
  const [jenis, setJenis] = useState<"bahan" | "kemasan">("bahan");
  const [hpp, setHpp] = useState<{ nama: string; items: ItemHpp[] }[]>([]);
  const [diubah, setDiubah] = useState<string | null>(null); // bahan terakhir yang harganya diubah
  const [galat, setGalat] = useState("");

  useEffect(() => {
    if (!user) return;
    // Hanya untuk peringatan "hitungan terdampak"; bila gagal, halaman tetap bisa dipakai
    ambil((sb) => sb.from("hpp").select("nama,items"))
      .then((data) => setHpp((data as typeof hpp) ?? []))
      .catch((e) => laporGalat(e, "harga-bahan:muat-hpp"));
  }, [user]);
  const namaDiubah = BAHAN.find((b) => b.key === diubah)?.nama;
  const terdampak = namaDiubah ? hpp.filter((h) => h.items.some((i) => i.nama.trim().toLowerCase() === namaDiubah.toLowerCase())) : [];

  const list = BAHAN.filter((b) => b.jenis === jenis && b.nama.toLowerCase().includes(q.toLowerCase()));

  return (
    <main>
      <Header judul="Harga Bahan" kembali="/" />
      <p className="text-sm text-teks-2">
        Ubah harga sesuai pasar atau toko langgananmu. Semua hitungan modal di resep dan rencana jualan ikut berubah.
        {!user && " (Tersimpan di perangkat ini. Masuk agar tersimpan di akun.)"}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setLembarWilayah(true)} className="kartu kartu-tekan flex items-center gap-2.5 p-3 text-left">
          <MapPin size={22} className="shrink-0 text-brand-700" aria-hidden />
          <span className="min-w-0 flex-1 leading-tight"><span className="block text-caption text-teks-2">Wilayah harga</span><span className="block truncate text-sm font-bold">{w.nama}{faktor !== 1 ? ` (+${Math.round((faktor - 1) * 100)}%)` : ""}</span></span>
        </button>
        <button type="button" onClick={() => setLembarStruk(true)} className="kartu kartu-tekan flex items-center gap-2.5 p-3 text-left">
          <IkonStruk size={22} className="shrink-0 text-brand-700" aria-hidden />
          <span className="min-w-0 flex-1 leading-tight"><span className="block text-caption text-teks-2">Perbarui dari</span><span className="block text-sm font-bold">Struk belanja</span></span>
        </button>
      </div>
      {saranWilayah && saranWilayah !== "jawa" && (
        <button type="button" onClick={() => setWilayah(saranWilayah)} className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-xl bg-peringatan-50 px-3 py-2.5 text-left text-sm">
          <MapPin size={16} className="shrink-0" aria-hidden />
          <span className="flex-1">Kamu di {profil?.kota}? Pakai harga wilayah {WILAYAH.find((x) => x.k === saranWilayah)?.nama}.</span>
          <ChevronRight size={16} aria-hidden />
        </button>
      )}
      {galat && <div className="mt-3"><Kotak nada="bahaya">{galat}</Kotak></div>}
      {terdampak.length > 0 && (
        <p role="alert" className="mt-3 rounded-xl bg-peringatan-50 px-3 py-2 text-sm text-peringatan ring-1 ring-peringatan/20">
          {namaDiubah} dipakai di {terdampak.length} hitungan HPP-mu ({terdampak.slice(0, 3).map((h) => h.nama).join(", ")}{terdampak.length > 3 ? ", …" : ""}).{" "}
          <Link href="/hpp" className="font-bold underline">Cek modal & harga jual barunya</Link>
        </p>
      )}
      <div className="lg:mt-3 lg:flex lg:items-center lg:gap-3">
      <div className="mt-3 flex shrink-0 gap-2 lg:mt-0">
        <button aria-pressed={jenis === "bahan"} className={`chip ${jenis === "bahan" ? "chip-aktif" : ""}`} onClick={() => setJenis("bahan")}>Bahan</button>
        <button aria-pressed={jenis === "kemasan"} className={`chip ${jenis === "kemasan" ? "chip-aktif" : ""}`} onClick={() => setJenis("kemasan")}>Kemasan</button>
      </div>
      <label className="relative mt-3 block lg:mt-0 lg:flex-1">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-teks-3" />
        <span className="sr-only">Cari bahan</span>
        <input type="search" className="input pl-10" placeholder="Cari bahan" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      </div>
      <ul className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-2 lg:gap-3 2xl:grid-cols-3">
        {list.length === 0 && <li className="col-span-full py-8 text-center text-sm text-teks-2">Bahan &quot;{q}&quot; tidak ditemukan.</li>}
        {list.map((b) => {
          const ov = hargaSendiri[b.key];
          const nilai = harga[b.key]?.hargaBeli ?? b.hargaBeli;
          const bawaan = hargaWilayah(b, faktor);
          return (
            <li key={b.key} className={`kartu flex items-center gap-3 p-3 ${ov ? "ring-2 ring-peringatan" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-semibold leading-snug">{b.nama}</p>
                <p className="text-caption text-teks-2">per {b.kemasanBeli}{ov ? ` · bawaan ${rupiah(bawaan)}` : ""}</p>
                {baru === b.key && <p role="status" className="mt-0.5 flex items-center gap-1 text-caption font-semibold text-sukses"><Check size={12} strokeWidth={3} /> Tersimpan, resep ikut dihitung ulang</p>}
              </div>
              <label className="relative">
                <span className="sr-only">Harga {b.nama} per {b.kemasanBeli}</span>
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-teks-3">Rp</span>
                <KolomHarga
                  nilai={nilai}
                  simpan={async (v) => {
                    const g = await setHarga(b.key, b.isiBeli, v);
                    setGalat(g ?? "");
                    if (g) return;
                    setBaru(b.key);
                    setDiubah(b.key);
                    setTimeout(() => setBaru((k) => (k === b.key ? null : k)), 2000);
                  }}
                />
              </label>
              {ov && (
                <button aria-label={`Kembalikan harga bawaan ${b.nama}`} onClick={async () => { const g = await resetHarga(b.key); setGalat(g ?? ""); if (!g) setDiubah(b.key); }} className="-mr-1 grid size-11 shrink-0 place-items-center rounded-full text-teks-3 hover:bg-black/5"><RotateCcw size={16} /></button>
              )}
            </li>
          );
        })}
      </ul>

      <LembarBawah buka={lembarWilayah} tutup={() => setLembarWilayah(false)} judul="Wilayah harga bahan">
        <p className="text-sm text-teks-2">Harga bawaan memakai rata-rata pasar Jawa. Di luar Jawa, semua harga bawaan dinaikkan sesuai perkiraan ongkos kirim. Harga yang kamu isi sendiri tidak ikut berubah.</p>
        <ul className="mt-3 space-y-2">
          {WILAYAH.map((x) => {
            const aktif = (wilayah ?? "jawa") === x.k;
            return (
              <li key={x.k}>
                <button type="button" aria-pressed={aktif} onClick={() => { setWilayah(x.k === "jawa" ? null : x.k); setLembarWilayah(false); }} className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left ${aktif ? "bg-brand-600 text-white" : "bg-white shadow-lembut"}`}>
                  <span className="min-w-0 flex-1"><span className="block font-bold">{x.nama}</span><span className={`block truncate text-caption ${aktif ? "text-white/85" : "text-teks-2"}`}>{x.contoh}</span></span>
                  <span className="text-sm font-bold">{x.faktor === 1 ? "Bawaan" : `+${Math.round((x.faktor - 1) * 100)}%`}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-caption text-teks-3">Wilayah tersimpan di HP ini. Persentase adalah perkiraan; ubah harga bahan yang paling sering kamu beli supaya hitungan paling tepat.</p>
      </LembarBawah>

      <LembarStruk buka={lembarStruk} tutup={() => setLembarStruk(false)} simpan={async (daftar) => {
        for (const x of daftar) {
          const g = await setHarga(x.bahan!.key, x.bahan!.isiBeli, x.hargaPerKemasan!);
          if (g) return g;
        }
        setDiubah(daftar[0]?.bahan?.key ?? null);
        return null;
      }} />
    </main>
  );
}

/** Harga satu bahan: disimpan setelah selesai mengetik. Kolom yang dikosongkan kembali ke harga terakhir. */
function KolomHarga({ nilai, simpan }: { nilai: number; simpan: (v: number) => void }) {
  const [v, setV] = useState(nilai);
  useEffect(() => {
    setV(nilai);
  }, [nilai]);
  return (
    <NumInput
      desimal={false}
      enterKeyHint="done"
      className="input w-28 py-2 pl-8 text-right"
      value={v}
      onChange={setV}
      onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
      onBlur={() => { if (v > 0 && v !== nilai) simpan(v); else setV(nilai); }}
    />
  );
}

/** Tempel teks struk belanja, cocokkan ke katalog, lalu simpan harga yang dicentang */
function LembarStruk({ buka, tutup, simpan }: { buka: boolean; tutup: () => void; simpan: (d: CocokStruk[]) => Promise<string | null> }) {
  const [teks, setTeks] = useState("");
  const [hasil, setHasil] = useState<CocokStruk[] | null>(null);
  const [pilih, setPilih] = useState<Set<number>>(new Set());
  const [status, setStatus] = useState("");
  const [proses, setProses] = useState(false);
  const baca = () => {
    const h = cocokkanStruk(teks, BAHAN);
    setHasil(h);
    setPilih(new Set(h.map((x, i) => (x.bahan ? i : -1)).filter((i) => i >= 0)));
    setStatus(h.length ? "" : "Belum ada baris barang + harga yang terbaca. Pastikan tiap barang satu baris, harga di akhir baris.");
  };
  const kirim = async () => {
    if (!hasil || proses) return;
    const d = hasil.filter((x, i) => pilih.has(i) && x.bahan && x.hargaPerKemasan);
    if (!d.length) return setStatus("Centang minimal satu bahan.");
    setStatus("");
    setProses(true);
    const g = await simpan(d);
    setProses(false);
    if (g) return setStatus(g);
    setStatus(`${d.length} harga bahan diperbarui. Semua hitungan resep ikut berubah.`);
    setHasil(null);
    setTeks("");
  };
  return (
    <LembarBawah buka={buka} tutup={tutup} judul="Perbarui harga dari struk" kaki={hasil ? <Tombol penuh memuat={proses} onClick={kirim}>{proses ? "Menyimpan..." : `Simpan ${pilih.size} harga`}</Tombol> : <Tombol penuh onClick={baca} disabled={!teks.trim()}>Baca struk</Tombol>}>
        <p className="text-sm text-teks-2">Tempel teks struk (di HP: buka foto struk di Galeri / Google Lens, tekan &quot;Salin teks&quot;) atau ketik: satu barang per baris, harga di akhir. Contoh: <i>Segitiga Biru 1kg 14.500</i></p>
        {!hasil ? (
          <textarea aria-label="Teks struk belanja" className="input mt-3 min-h-40 font-mono text-sm" value={teks} onChange={(e) => setTeks(e.target.value)} placeholder={"Tepung terigu 1kg 14.500\nTelur 1kg 29.000\nMinyak goreng 2L 38.000"} />
        ) : (
          <ul className="mt-3 space-y-2">
            {hasil.map((x, i) => (
              <li key={i} className={`flex items-center gap-3 rounded-2xl p-3 ${x.bahan ? "bg-white shadow-lembut" : "bg-kertas/60"}`}>
                <input type="checkbox" aria-label={`Pakai harga ${x.teks}`} className="size-5 accent-brand-600" disabled={!x.bahan} checked={pilih.has(i)} onChange={() => { const s = new Set(pilih); if (s.has(i)) s.delete(i); else s.add(i); setPilih(s); }} />
                <span className="min-w-0 flex-1 text-sm leading-tight">
                  <span className="block truncate font-semibold">{x.teks}</span>
                  {x.bahan ? <span className="block text-caption text-teks-2">Cocok dengan {x.bahan.nama}: <b>{rupiah(x.hargaPerKemasan!)}</b> per {x.bahan.kemasanBeli}</span> : <span className="block text-caption text-teks-3">Tidak ada di katalog, ubah manual di daftar</span>}
                </span>
              </li>
            ))}
            <li><button type="button" onClick={() => setHasil(null)} className="min-h-11 text-sm font-bold text-brand-700">Ubah teks struk</button></li>
          </ul>
        )}
        {status && <p role="status" className="mt-2 text-sm font-semibold text-teks-2">{status}</p>}
    </LembarBawah>
  );
}
