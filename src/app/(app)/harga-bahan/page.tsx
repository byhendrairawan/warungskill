"use client";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { BAHAN } from "@/data/bahan";
import { rupiah } from "@/lib/hitung";
import { Search, RotateCcw } from "lucide-react";

export default function HargaBahan() {
  const { harga, setHarga, resetHarga, user } = useAuth();
  const [q, setQ] = useState("");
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
        <button className={`chip ${jenis === "bahan" ? "chip-aktif" : ""}`} onClick={() => setJenis("bahan")}>Bahan</button>
        <button className={`chip ${jenis === "kemasan" ? "chip-aktif" : ""}`} onClick={() => setJenis("kemasan")}>Kemasan</button>
      </div>
      <label className="relative mt-3 block">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-tinta/40" />
        <input className="input pl-10" placeholder="Cari bahan" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      <ul className="mt-3 space-y-2">
        {list.map((b) => {
          const ov = harga[b.key];
          const nilai = ov?.hargaBeli ?? b.hargaBeli;
          return (
            <li key={b.key} className={`kartu flex items-center gap-3 p-3 ${ov ? "ring-kunyit-500" : ""}`}>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{b.nama}</p>
                <p className="text-xs text-tinta/60">per {b.kemasanBeli}{ov ? ` · bawaan ${rupiah(b.hargaBeli)}` : ""}</p>
              </div>
              <input
                type="number"
                inputMode="numeric"
                className="input w-28 py-2 text-right"
                defaultValue={nilai}
                key={nilai}
                onBlur={(e) => {
                  const v = Number(e.target.value);
                  if (v > 0 && v !== nilai) setHarga(b.key, b.isiBeli, v);
                }}
              />
              {ov && (
                <button aria-label="Kembalikan harga bawaan" onClick={() => resetHarga(b.key)} className="p-1 text-tinta/40"><RotateCcw size={16} /></button>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
