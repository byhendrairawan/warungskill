"use client";
import { denganKatalog } from "@/components/DenganKatalog";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Minus, Plus, Search, Share2, Trash2, X } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { FotoResep } from "@/components/ui";
import type { ResepKartu } from "@/data/kategori";
import { belanjaGabungan, formatJumlah, teksBelanja, type Pilihan } from "@/lib/belanja";
import { rupiah } from "@/lib/hitung";

const LS_PILIH = "ws_belanja_gabungan";
const LS_CENTANG = "ws_belanja_centang";

const baca = <T,>(k: string, awal: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : awal;
  } catch {
    return awal;
  }
};
const tulis = (k: string, v: unknown) => {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
};

function BelanjaGabungan({ resep }: { resep: ResepKartu[] }) {
  const { harga } = useAuth();
  const sp = useSearchParams();
  const [pilihan, setPilihan] = useState<Pilihan[]>([]);
  const [centang, setCentang] = useState<string[]>([]);
  const [cari, setCari] = useState("");
  const [muat, setMuat] = useState(false);

  useEffect(() => {
    let p = baca<Pilihan[]>(LS_PILIH, []).filter((x) => resep.some((r) => r.slug === x.slug));
    const dari = sp.get("resep");
    if (dari && resep.some((r) => r.slug === dari) && !p.some((x) => x.slug === dari)) p = [...p, { slug: dari, batch: 1 }];
    setPilihan(p);
    setCentang(baca<string[]>(LS_CENTANG, []));
    setMuat(true);
  }, [resep, sp]);
  useEffect(() => { if (muat) tulis(LS_PILIH, pilihan); }, [pilihan, muat]);
  useEffect(() => { if (muat) tulis(LS_CENTANG, centang); }, [centang, muat]);

  const h = useMemo(() => belanjaGabungan(resep, pilihan, harga), [resep, pilihan, harga]);
  const hasil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q) return [];
    return resep.filter((r) => r.nama.toLowerCase().includes(q) && !pilihan.some((p) => p.slug === r.slug)).slice(0, 8);
  }, [cari, resep, pilihan]);

  const tambah = (slug: string) => { setPilihan([...pilihan, { slug, batch: 1 }]); setCari(""); };
  const ubah = (slug: string, d: number) => setPilihan(pilihan.map((p) => (p.slug === slug ? { ...p, batch: Math.min(50, Math.max(1, p.batch + d)) } : p)));
  const hapus = (slug: string) => setPilihan(pilihan.filter((p) => p.slug !== slug));
  const toggle = (k: string) => setCentang(centang.includes(k) ? centang.filter((x) => x !== k) : [...centang, k]);
  const sudah = h.baris.filter((x) => centang.includes(x.key));
  const sisaBayar = h.total - h.gas - sudah.reduce((s, x) => s + x.harga, 0);

  return (
    <main>
      <Header judul="Belanja Gabungan" kembali="/alat" />
      <p className="-mt-2 mb-4 text-sm text-teks-2">Pilih beberapa menu yang mau dimasak, lalu dapatkan satu daftar belanja. Bahan yang sama dijumlahkan, jadi tidak beli dobel.</p>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <section className="kartu p-4 lg:sticky lg:top-20">
        <p className="label">Menu yang mau dimasak</p>
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-teks-3" aria-hidden />
          <input className="input pl-10" placeholder="Cari resep, mis. risol, brownies" value={cari} onChange={(e) => setCari(e.target.value)} aria-label="Cari resep" />
          {cari && <button className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full text-teks-3" onClick={() => setCari("")} aria-label="Hapus pencarian"><X size={18} /></button>}
        </div>
        {hasil.length > 0 && (
          <ul className="mt-2 divide-y divide-garis rounded-2xl border border-garis">
            {hasil.map((r) => (
              <li key={r.slug}>
                <button className="flex w-full items-center gap-3 px-3 py-2.5 text-left" onClick={() => tambah(r.slug)}>
                  <FotoResep r={r} className="size-10 shrink-0 rounded-xl" />
                  <span className="flex-1 text-sm font-semibold">{r.nama}<span className="block text-caption font-normal text-teks-3">{r.hasil} {r.satuan} sekali masak</span></span>
                  <Plus size={18} className="text-brand-700" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {cari.trim() && hasil.length === 0 && <p className="mt-2 text-sm text-teks-3">Resep tidak ditemukan.</p>}

        {h.resep.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {h.resep.map((r) => (
              <li key={r.slug} className="flex flex-wrap items-center justify-end gap-x-1 gap-y-1 rounded-2xl bg-brand-50 px-3 py-2">
                <div className="min-w-32 flex-1">
                  <p className="line-clamp-2 text-sm font-bold leading-tight">{r.nama}</p>
                  <p className="text-caption text-teks-3">{r.batch}x masak · {r.porsi} {r.satuan}</p>
                </div>
                <button className="grid size-11 place-items-center rounded-full bg-white" onClick={() => ubah(r.slug, -1)} aria-label={`Kurangi ${r.nama}`}><Minus size={16} /></button>
                <span className="w-5 text-center font-bold">{r.batch}</span>
                <button className="grid size-11 place-items-center rounded-full bg-brand-600 text-white" onClick={() => ubah(r.slug, 1)} aria-label={`Tambah ${r.nama}`}><Plus size={16} /></button>
                <button className="grid size-11 place-items-center text-teks-3" onClick={() => hapus(r.slug)} aria-label={`Hapus ${r.nama}`}><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-teks-3">Belum ada menu. Cari dan tambahkan minimal dua menu supaya terasa hematnya.</p>
        )}
      </section>

      {h.baris.length === 0 && <p className="hidden rounded-2xl bg-kertas p-6 text-center text-sm text-teks-2 lg:block">Daftar belanja muncul di sini setelah menu dipilih.</p>}
      {h.baris.length > 0 && (
        <div>
          <section className="nota mt-4 lg:mt-0">
            <div className="nota-baris"><span className="text-teks-2">Bahan & kemasan</span><span className="font-semibold">{rupiah(h.total - h.gas)}</span></div>
            <div className="nota-baris"><span className="text-teks-2">Gas</span><span className="font-semibold">{rupiah(h.gas)}</span></div>
            <div className="nota-garis" />
            <div className="nota-baris text-base"><span className="font-bold">Total belanja</span><span className="font-extrabold">{rupiah(h.total)}</span></div>
            {h.hemat > 0 && <p className="pb-1 text-sm font-semibold text-sukses">Hemat {rupiah(h.hemat)} dibanding belanja per resep</p>}
            {sudah.length > 0 && <p className="pb-1 text-caption text-teks-2">Sudah dibeli {sudah.length} dari {h.baris.length} barang, sisa ±{rupiah(sisaBayar)}.</p>}
          </section>

          {(["bahan", "kemasan"] as const).map((j) => {
            const isi = h.baris.filter((x) => x.jenis === j);
            if (!isi.length) return null;
            return (
              <section key={j} className="kartu mt-4 p-4">
                <h3 className="judul text-lg font-bold">{j === "bahan" ? "Bahan" : "Kemasan"}</h3>
                <ul className="mt-1 divide-y divide-garis">
                  {isi.map((x) => {
                    const ok = centang.includes(x.key);
                    return (
                      <li key={x.key}>
                        <label className="flex cursor-pointer items-start gap-3 py-2.5 text-sm">
                          <input type="checkbox" className="peer sr-only" checked={ok} onChange={() => toggle(x.key)} />
                          <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 ${ok ? "border-sukses bg-sukses text-white" : "border-tinta/30"}`} aria-hidden>{ok && <Check size={14} strokeWidth={3} />}</span>
                          <span className={`flex-1 ${ok ? "text-teks-3 line-through" : ""}`}>
                            <b className="font-semibold">{x.nama}</b>
                            <span className="block text-caption text-teks-3">Beli {x.beli} x {x.kemasanBeli} · pakai {formatJumlah(x.pakai, x.satuan)}{x.sisa > 0 ? ` · sisa ${formatJumlah(x.sisa, x.satuan)}` : ""}</span>
                            {x.untuk.length > 1 && <span className="block text-caption text-brand-700">Untuk {x.untuk.join(", ")}</span>}
                          </span>
                          <b className={`whitespace-nowrap ${ok ? "text-teks-3" : ""}`}>{rupiah(x.harga)}</b>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button className="tombol-2" onClick={() => setCentang([])} disabled={!centang.length}>Hapus centang</button>
            <a className="tombol" href={`https://wa.me/?text=${encodeURIComponent(teksBelanja(h))}`} target="_blank" rel="noreferrer"><Share2 size={18} />Kirim ke WA</a>
          </div>
          <p className="mt-2 text-caption text-teks-3">Harga mengikuti daftar Harga Bahan. Ubah di menu Harga Bahan supaya sesuai pasar di kotamu.</p>
        </div>
      )}
      </div>
    </main>
  );
}

export default denganKatalog(BelanjaGabungan, "Belanja Gabungan", "/alat");
