"use client";
import Link from "next/link";
import { KATEGORI, type Kategori, type ResepKartu } from "@/data/kategori";
import { hitungResep, rupiah, type HargaOverride } from "@/lib/hitung";
import { usePathname } from "next/navigation";
import { LockKeyhole, CheckCircle2, Drumstick, Cookie, Soup, CupSoda, Snowflake, Globe, GlassWater, type LucideIcon } from "lucide-react";
import { fotoResep } from "@/data/foto-resep";

const IKON_KATEGORI: Record<Kategori, LucideIcon> = {
  "camilan-gurih": Drumstick,
  "camilan-manis": Cookie,
  "makanan-berat": Soup,
  minuman: CupSoda,
  frozen: Snowflake,
  "jajanan-dunia": Globe,
  "minuman-dunia": GlassWater,
};

/** Foto resep, atau bidang polos berikon kategori bila fotonya belum ada */
export function FotoResep({ r, className = "", besar, prioritas }: { r: ResepKartu; className?: string; besar?: boolean; prioritas?: boolean }) {
  const asli = fotoResep(r.slug);
  if (asli) {
    // Daftar & kartu memakai foto mini 320px (dibuat otomatis saat build), detail memakai foto asli.
    const src = besar ? asli : asli.replace("/resep/", "/resep/kecil/");
    const cepat = besar || prioritas;
    return <img src={src} alt={besar ? r.nama : ""} loading={cepat ? "eager" : "lazy"} fetchPriority={cepat ? "high" : "auto"} decoding="async" width={besar ? 1024 : 160} height={besar ? 768 : 160} className={`object-cover ${className}`} />;
  }
  const Ikon = IKON_KATEGORI[r.kategori];
  return (
    <div className={`grid place-items-center bg-kertas text-tinta/35 ${className}`} aria-hidden>
      <Ikon size={besar ? 56 : 28} strokeWidth={1.5} />
    </div>
  );
}

export function KartuResep({ r, harga, prioritas }: { r: ResepKartu; harga: HargaOverride; prioritas?: boolean }) {
  const h = hitungResep(r, harga);
  const k = KATEGORI[r.kategori];
  return (
    <Link href={`/resep/${r.slug}`} className="kartu-tekan -mx-1 flex gap-3 rounded-xl px-1 py-3 [content-visibility:auto] [contain-intrinsic-size:auto_112px]">
      <FotoResep r={r} prioritas={prioritas} className="size-[88px] shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-tinta/65">{r.asal ? r.asal : k.nama} · {r.durasiMenit} mnt · {r.kesulitan}</p>
        <h3 className="mt-0.5 truncate font-bold leading-tight">{r.nama}</h3>
        {r.nonHalal && <span className="mt-1 inline-block rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-bold text-red-800">NON-HALAL</span>}
        <p className="mt-1.5 text-xs text-tinta/70">
          Modal {rupiah(h.hppPerPorsi)} <span className="text-tinta/40">→</span> jual {rupiah(r.hargaJual)}
        </p>
        <p className="mt-0.5 text-sm font-bold text-brand-700">+{rupiah(h.untungPerPorsi)} <span className="font-medium text-tinta/65">/{r.satuan}</span></p>
      </div>
    </Link>
  );
}

export function Stat({ label, nilai, warna = "text-tinta", kecil }: { label: string; nilai: string; warna?: string; kecil?: string }) {
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-garis">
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
      <Ikon size={28} strokeWidth={1.75} className="text-brand-700" />
      <h2 className="mt-3 text-xl font-bold leading-snug">{pesan}</h2>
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
        <div key={i} className="h-20 animate-pulse rounded-xl bg-kertas" />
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
