"use client";
import { Search } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Chip } from "@/components/dasar";
import { FotoResep } from "@/components/ui";
import { ALAT_MAP } from "@/data/bahan";
import type { ResepKartu } from "@/data/kategori";
import { galatJaringan } from "@/lib/antrean";
import { cariDi } from "@/lib/cari";
import { ambil } from "@/lib/db";
import { hitungResep, rupiah, type HargaOverride } from "@/lib/hitung";
import { hitungHpp, type DataHpp } from "@/lib/hpp";
import { laporGalat } from "@/lib/lapor";
import type { Rencana } from "@/lib/rencana";

/** Alat yang hampir selalu ada di dapur rumah: dianggap sudah punya sampai dicentang */
const ALAT_RUMAH = new Set(["kompor", "tabung-gas", "wajan", "panci", "baskom", "spatula", "saringan", "teflon"]);
export const hargaAlat = (kunci: string[]) => kunci.reduce((s, k) => s + (ALAT_MAP[k]?.harga ?? 0), 0);

export function isiDariResep(r: ResepKartu, ov: HargaOverride): Partial<Rencana> {
  const h = hitungResep(r, ov);
  const beli = r.alat.filter((k) => ALAT_MAP[k] && !ALAT_RUMAH.has(k));
  return { menu: r.nama, resep: r.slug, satuan: r.satuan, hpp: Math.round(h.hppPerPorsi), harga: r.hargaJual, hasil: r.hasil, menitMasak: r.durasiMenit, belanja: Math.round(h.totalBelanja), alat: hargaAlat(beli), alatBeli: beli.join(","), porsi: r.hasil };
}

/** Mengisi rencana dari hitungan HPP yang tersimpan atau dari resep di app */
export function PilihMenu({ resep, pilih }: { resep: ResepKartu[] | null; pilih: (p: Partial<Rencana>) => void }) {
  const { user, harga } = useAuth();
  const uid = user?.id;
  const [q, setQ] = useState("");
  const cari = useDeferredValue(q);
  const [hpp, setHpp] = useState<DataHpp[]>([]);
  useEffect(() => {
    if (!uid) return;
    let batal = false;
    ambil((sb) => sb.from("hpp").select("*").order("updated_at", { ascending: false }).limit(8))
      .then((d) => !batal && setHpp((d ?? []) as DataHpp[]))
      .catch((e) => {
        if (!galatJaringan(e)) laporGalat(e, "rencana:hpp");
      });
    return () => {
      batal = true;
    };
  }, [uid]);
  const hasil = useMemo(() => (resep && cari.trim() ? cariDi(cari, resep, (r) => [r.nama], 6).isi : []), [resep, cari]);
  const dariHpp = (d: DataHpp) => {
    const h = hitungHpp(d);
    const r = resep?.find((x) => x.slug === d.dari_resep);
    pilih({ ...(r ? isiDariResep(r, harga) : { resep: "", alat: 0, alatBeli: "" }), menu: d.nama, satuan: d.satuan || "porsi", hpp: Math.round(h.hpp), harga: Number(d.harga_jual) || 0, hasil: d.porsi, porsi: d.porsi, belanja: Math.round(h.total) });
  };
  return (
    <div className="space-y-3">
      {hpp.length > 0 && (
        <div>
          <p className="label">Dari hitungan HPP-mu</p>
          <div className="flex flex-wrap gap-2">{hpp.map((d) => <Chip key={d.id} className="h-auto text-left whitespace-normal" onClick={() => dariHpp(d)}><span className="min-w-0 [overflow-wrap:anywhere]">{d.nama || "Tanpa nama"}</span></Chip>)}</div>
        </div>
      )}
      <div>
        <label htmlFor="ru-cari" className="label">{hpp.length > 0 ? "Atau dari resep di app" : "Ambil dari resep di app"}</label>
        <div className="relative">
          <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-teks-3" />
          <input id="ru-cari" className="input pl-11" value={q} onChange={(e) => setQ(e.target.value.slice(0, 60))} placeholder="Ketik nama menu" autoComplete="off" />
        </div>
      </div>
      {cari.trim() && (
        <ul className="divide-y divide-garis" aria-label="Hasil pencarian resep">
          {hasil.map((r) => {
            const h = hitungResep(r, harga);
            return (
              <li key={r.slug}>
                <button type="button" onClick={() => { pilih(isiDariResep(r, harga)); setQ(""); }} className="kartu-tekan flex min-h-14 w-full items-center gap-3 py-2 text-left">
                  <FotoResep r={r} className="size-11 shrink-0 rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold leading-snug">{r.nama}</span>
                    <span className="block text-caption text-teks-2">Modal {rupiah(h.hppPerPorsi)}, jual {rupiah(r.hargaJual)}</span>
                  </span>
                </button>
              </li>
            );
          })}
          {resep && hasil.length === 0 && <li className="py-3 text-sm text-teks-2">Tidak ada resep itu. Isi sendiri di bawah.</li>}
          {!resep && <li className="py-3 text-sm text-teks-2">Memuat daftar resep…</li>}
        </ul>
      )}
    </div>
  );
}
