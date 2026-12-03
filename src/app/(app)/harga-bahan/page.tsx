"use client";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { BAHAN } from "@/data/bahan";
import { rupiah } from "@/lib/hitung";
import { Search, RotateCcw, Check } from "lucide-react";

export default function HargaBahan() {
  const { harga, setHarga, resetHarga, user } = useAuth();
  const [q, setQ] = useState("");
  const [baru, setBaru] = useState<string | null>(null);
  const [jenis, setJenis] = useState<"bahan" | "kemasan">("bahan");
  const list = BAHAN.filter((b) => b.jenis === jenis && b.nama.toLowerCase().includes(q.toLowerCase()));

  return (
    <main>
      <Header judul="Harga Bahan" kembali="/" />
      <p className="text-sm text-tinta/70">
        Ubah harga sesuai pasar atau toko langgananmu. Semua hitungan modal di resep dan rencana jualan ikut berubah.
        {!user && " (Tersimpan di perangkat ini. Masuk agar tersimpan di akun.)"}
      </p>
      <div className="mt-3 flex gap-2">
        <button aria-pressed={jenis === "bahan"} className={`chip ${jenis === "bahan" ? "chip-aktif" : ""}`} onClick={() => setJenis("bahan")}>Bahan</button>
        <button aria-pressed={jenis === "kemasan"} className={`chip ${jenis === "kemasan" ? "chip-aktif" : ""}`} onClick={() => setJenis("kemasan")}>Kemasan</button>
      </div>
      <label className="relative mt-3 block">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-tinta/55" />
        <span className="sr-only">Cari bahan</span>
        <input type="search" className="input pl-10" placeholder="Cari bahan" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <ul className="mt-3 space-y-2">
        {list.length === 0 && <li className="py-8 text-center text-sm text-tinta/70">Bahan &quot;{q}&quot; tidak ditemukan.</li>}
        {list.map((b) => {
          const ov = harga[b.key];
          const nilai = ov?.hargaBeli ?? b.hargaBeli;
          return (
            <li key={b.key} className={`kartu flex items-center gap-3 p-3 ${ov ? "ring-2 ring-kunyit-500" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{b.nama}</p>
                <p className="text-xs text-tinta/70">per {b.kemasanBeli}{ov ? ` · bawaan ${rupiah(b.hargaBeli)}` : ""}</p>
                {baru === b.key && <p role="status" className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-untung"><Check size={12} strokeWidth={3} /> Tersimpan, resep ikut dihitung ulang</p>}
              </div>
              <label className="relative">
                <span className="sr-only">Harga {b.nama} per {b.kemasanBeli}</span>
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-tinta/65">Rp</span>
                <input
                  type="number"
                  inputMode="numeric"
                  enterKeyHint="done"
                  className="input w-28 py-2 pl-8 text-right"
                  defaultValue={nilai}
                  key={nilai}
                  onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                  onBlur={(e) => {
                    const v = Number(e.target.value);
                    if (v > 0 && v !== nilai) {
                      setHarga(b.key, b.isiBeli, v);
                      setBaru(b.key);
                      setTimeout(() => setBaru((k) => (k === b.key ? null : k)), 2000);
                    }
                  }}
                />
              </label>
              {ov && (
                <button aria-label={`Kembalikan harga bawaan ${b.nama}`} onClick={() => resetHarga(b.key)} className="-mr-1 grid size-10 shrink-0 place-items-center rounded-full text-tinta/55 hover:bg-black/5"><RotateCcw size={16} /></button>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
