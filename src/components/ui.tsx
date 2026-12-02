"use client";
import Link from "next/link";
import { KATEGORI, type Resep } from "@/data/resep";
import { hitungResep, rupiah, type HargaOverride } from "@/lib/hitung";
import { usePathname } from "next/navigation";
import { Clock, Gauge, LockKeyhole, CheckCircle2, type LucideIcon } from "lucide-react";
import { fotoResep } from "@/data/foto-resep";

export function KartuResep({ r, harga }: { r: Resep; harga: HargaOverride }) {
  const h = hitungResep(r, harga);
  const k = KATEGORI[r.kategori];
  return (
    <Link href={`/resep/${r.slug}`} className="kartu kartu-tekan flex gap-3 p-3">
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
        <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: `color-mix(in srgb, ${k.warna} 72%, black)` }}>
          {k.nama}
        </p>
        <h3 className="truncate font-bold leading-tight">{r.nama}</h3>
        <div className="mt-1 flex gap-3 text-xs text-tinta/70">
          <span className="flex items-center gap-1"><Clock size={12} />{r.durasiMenit} mnt</span>
          <span className="flex items-center gap-1"><Gauge size={12} />{r.kesulitan}</span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span>Modal <b>{rupiah(h.hppPerPorsi)}</b></span>
          <span>Jual <b>{rupiah(r.hargaJual)}</b></span>
          <span className="rounded-full bg-brand-50 px-2 py-0.5 font-bold text-brand-700">Untung {rupiah(h.untungPerPorsi)}</span>
        </div>
      </div>
    </Link>
  );
}

export function Stat({ label, nilai, warna = "text-tinta", kecil }: { label: string; nilai: string; warna?: string; kecil?: string }) {
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-black/5">
      <p className="text-xs text-tinta/70">{label}</p>
      <p className={`text-lg font-extrabold leading-tight ${warna}`}>{nilai}</p>
      {kecil && <p className="text-[11px] text-tinta/65">{kecil}</p>}
    </div>
  );
}

export function PerluMasuk({
  pesan,
  manfaat = ["Data tersimpan aman di akunmu", "Bisa dibuka dari HP mana saja", "Gratis, cukup pakai email"],
  ikon: Ikon = LockKeyhole,
}: {
  pesan: string;
  manfaat?: string[];
  ikon?: LucideIcon;
}) {
  const path = usePathname();
  const lanjut = encodeURIComponent(path || "/");
  return (
    <div className="kartu p-5">
      <div className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        <Ikon size={24} />
      </div>
      <p className="mt-3 text-lg font-extrabold leading-snug">{pesan}</p>
      <ul className="mt-3 space-y-2">
        {manfaat.map((m) => (
          <li key={m} className="flex items-start gap-2 text-sm text-tinta/80">
            <CheckCircle2 size={18} className="mt-px shrink-0 text-brand-500" />
            {m}
          </li>
        ))}
      </ul>
      <Link href={`/masuk?lanjut=${lanjut}`} className="tombol mt-5 w-full">Daftar gratis</Link>
      <p className="mt-3 text-center text-sm text-tinta/70">
        Sudah punya akun?{" "}
        <Link href={`/masuk?mode=masuk&lanjut=${lanjut}`} className="font-semibold text-brand-700 underline-offset-2 hover:underline">Masuk</Link>
      </p>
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
