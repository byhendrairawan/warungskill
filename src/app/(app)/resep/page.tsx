"use client";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { KartuResep } from "@/components/ui";
import { KATEGORI, RESEP, type Kategori } from "@/data/resep";
import { hitungResep } from "@/lib/hitung";
import { Search } from "lucide-react";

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

  return (
    <main>
      <Header judul="Resep Siap Jual" />
      <label className="relative block">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-tinta/40" />
        <input className="input pl-10" placeholder="Cari resep, mis. cireng" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        <button className={`chip ${kat === "semua" ? "chip-aktif" : ""}`} onClick={() => setKat("semua")}>Semua ({RESEP.length})</button>
        {(Object.keys(KATEGORI) as Kategori[]).map((k) => (
          <button key={k} className={`chip ${kat === k ? "chip-aktif" : ""}`} onClick={() => setKat(k)}>
            {KATEGORI[k].nama} ({RESEP.filter((r) => r.kategori === k).length})
          </button>
        ))}
      </div>
      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTER.map(({ k, t }) => (
          <button key={k} className={`chip text-xs ${f.has(k) ? "bg-kunyit-100 ring-kunyit-500" : ""}`} onClick={() => toggle(k)}>
            {f.has(k) ? "✓ " : ""}{t}
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {hasil.map((r) => <KartuResep key={r.slug} r={r} harga={harga} />)}
        {hasil.length === 0 && <p className="py-10 text-center text-tinta/50">Tidak ada resep yang cocok dengan filter ini.</p>}
      </div>
    </main>
  );
}
