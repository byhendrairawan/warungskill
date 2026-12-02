"use client";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { KartuResep } from "@/components/ui";
import { KATEGORI, RESEP, type Kategori } from "@/data/resep";
import { hitungResep } from "@/lib/hitung";
import { Search, X, SlidersHorizontal } from "lucide-react";

const FILTER = [
  { k: "mudah", t: "Mudah dibuat" },
  { k: "murah", t: "Harga jual ≤ Rp10rb" },
  { k: "modal", t: "Modal < Rp150rb" },
  { k: "untung", t: "Margin ≥ 50%" },
] as const;

export default function DaftarResep() {
  const { harga } = useAuth();
  const [q, setQ] = useState("");
  const [kat, setKat] = useState<Kategori | "semua">("semua");
  const [f, setF] = useState<Set<string>>(new Set());

  const hasil = useMemo(() => {
    return RESEP.filter((r) => {
      const h = hitungResep(r, harga);
      if (kat !== "semua" && r.kategori !== kat) return false;
      if (q && !r.nama.toLowerCase().includes(q.toLowerCase())) return false;
      if (f.has("mudah") && r.kesulitan !== "Mudah") return false;
      if (f.has("murah") && r.hargaJual > 10000) return false;
      if (f.has("modal") && h.totalBelanja >= 150000) return false;
      if (f.has("untung") && h.marginPersen < 50) return false;
      return true;
    });
  }, [q, kat, f, harga]);

  const toggle = (k: string) => {
    const s = new Set(f);
    if (s.has(k)) s.delete(k);
    else s.add(k);
    setF(s);
  };

  const adaFilter = q !== "" || kat !== "semua" || f.size > 0;
  const reset = () => { setQ(""); setKat("semua"); setF(new Set()); };

  return (
    <main>
      <Header judul="Resep Siap Jual" />
      <div className="sticky top-14 z-20 -mx-4 bg-krem/95 px-4 pb-2 backdrop-blur">
        <label className="relative block">
          <span className="sr-only">Cari resep</span>
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tinta/55" />
          <input type="search" enterKeyHint="search" className="input pl-10 pr-10" placeholder="Cari resep, mis. cireng" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && (
            <button type="button" aria-label="Hapus pencarian" onClick={() => setQ("")} className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-tinta/55 hover:bg-black/5">
              <X size={18} />
            </button>
          )}
        </label>
        <div className="gulir-x -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
          <button aria-pressed={kat === "semua"} className={`chip ${kat === "semua" ? "chip-aktif" : ""}`} onClick={() => setKat("semua")}>Semua ({RESEP.length})</button>
          {(Object.keys(KATEGORI) as Kategori[]).map((k) => (
            <button key={k} aria-pressed={kat === k} className={`chip ${kat === k ? "chip-aktif" : ""}`} onClick={() => setKat(k)}>
              {KATEGORI[k].nama} ({RESEP.filter((r) => r.kategori === k).length})
            </button>
          ))}
        </div>
        <div className="gulir-x -mx-4 mt-1.5 flex items-center gap-2 overflow-x-auto px-4 pb-1">
          <SlidersHorizontal size={16} className="shrink-0 text-tinta/55" aria-hidden />
          {FILTER.map(({ k, t }) => (
            <button key={k} aria-pressed={f.has(k)} className={`chip min-h-9 text-xs ${f.has(k) ? "bg-kunyit-100 font-semibold ring-kunyit-500" : ""}`} onClick={() => toggle(k)}>
              {f.has(k) ? "✓ " : ""}{t}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between text-sm">
        <p className="text-tinta/70" aria-live="polite"><b className="text-tinta">{hasil.length}</b> resep</p>
        {adaFilter && <button onClick={reset} className="min-h-9 font-semibold text-brand-700">Hapus filter</button>}
      </div>
      <div className="mt-2 space-y-3">
        {hasil.map((r) => <KartuResep key={r.slug} r={r} harga={harga} />)}
        {hasil.length === 0 && (
          <div className="kartu p-6 text-center">
            <p className="text-3xl" aria-hidden>🍳</p>
            <p className="mt-2 font-semibold">Belum ada resep yang cocok</p>
            <p className="mt-1 text-sm text-tinta/70">Coba kata lain atau kurangi filternya.</p>
            <button onClick={reset} className="tombol-2 mt-4">Lihat semua resep</button>
          </div>
        )}
      </div>
    </main>
  );
}
