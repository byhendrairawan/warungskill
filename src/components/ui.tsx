"use client";
import Link from "next/link";
import { KATEGORI, type Resep } from "@/data/resep";
import { hitungResep, rupiah, type HargaOverride } from "@/lib/hitung";
import { Clock, Gauge } from "lucide-react";
import { fotoResep } from "@/data/foto-resep";

export function KartuResep({ r, harga }: { r: Resep; harga: HargaOverride }) {
  const h = hitungResep(r, harga);
  const k = KATEGORI[r.kategori];
  return (
    <Link href={`/resep/${r.slug}`} className="kartu flex gap-3 p-3 transition hover:ring-brand-200">
      {fotoResep(r.slug) ? (
        <img src={fotoResep(r.slug)!} alt="" loading="lazy" decoding="async" width={80} height={80} className="size-20 shrink-0 rounded-xl object-cover" />
      ) : (
        <div
          className="grid size-20 shrink-0 place-items-center rounded-xl text-4xl"
          style={{ background: k.warna + "1A" }}
          aria-hidden
        >
          {r.emoji}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: k.warna }}>
          {k.nama}
        </p>
        <h3 className="truncate font-bold leading-tight">{r.nama}</h3>
        <div className="mt-1 flex gap-3 text-xs text-tinta/60">
          <span className="flex items-center gap-1"><Clock size={12} />{r.durasiMenit} mnt</span>
          <span className="flex items-center gap-1"><Gauge size={12} />{r.kesulitan}</span>
        </div>
        <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs">
          <span>Modal <b>{rupiah(h.hppPerPorsi)}</b></span>
          <span>Jual <b>{rupiah(r.hargaJual)}</b></span>
          <span className="font-bold text-brand-600">Untung {rupiah(h.untungPerPorsi)}</span>
        </div>
      </div>
    </Link>
  );
}

export function Stat({ label, nilai, warna = "text-tinta", kecil }: { label: string; nilai: string; warna?: string; kecil?: string }) {
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-black/5">
      <p className="text-xs text-tinta/60">{label}</p>
      <p className={`text-lg font-extrabold leading-tight ${warna}`}>{nilai}</p>
      {kecil && <p className="text-[11px] text-tinta/50">{kecil}</p>}
    </div>
  );
}

export function PerluMasuk({ pesan }: { pesan: string }) {
  return (
    <div className="kartu p-5 text-center">
      <p className="text-4xl">🔐</p>
      <p className="mt-2 font-semibold">{pesan}</p>
      <p className="mt-1 text-sm text-tinta/60">Gratis, cukup pakai email.</p>
      <Link href="/masuk" className="tombol mt-4 w-full">Masuk / Daftar</Link>
    </div>
  );
}

export function Memuat() {
  return (
    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 animate-pulse rounded-2xl bg-black/5" />
      ))}
    </div>
  );
}

export function NumInput({
  value,
  onChange,
  className = "input",
  placeholder,
  min = 0,
}: {
  value: number;
  onChange: (n: number) => void;
  className?: string;
  placeholder?: string;
  min?: number;
}) {
  return (
    <input
      type="number"
      inputMode="decimal"
      min={min}
      className={className}
      placeholder={placeholder}
      value={Number.isFinite(value) && value !== 0 ? value : value === 0 ? "" : ""}
      onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
    />
  );
}
