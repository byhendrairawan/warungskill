"use client";
/**
 * Komponen dasar design system WarungSkill (Desember 2026).
 * Aturan pakai ada di docs/design-system.md. Pakai komponen ini, bukan menyusun kelas Tailwind ulang di tiap halaman.
 */
import Link from "next/link";
import { cloneElement, isValidElement, useId, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle, type LucideIcon } from "lucide-react";
import { AngkaMuat } from "@/components/AngkaMuat";
import { NumInput } from "@/components/ui";

type Varian = "utama" | "kedua" | "hantu" | "bahaya";
const KELAS_VARIAN: Record<Varian, string> = {
  utama: "bg-brand-600 text-white hover:bg-brand-700",
  kedua: "bg-white text-tinta ring-1 ring-garis hover:bg-brand-50",
  hantu: "bg-transparent text-brand-700 hover:bg-brand-50",
  bahaya: "bg-white text-bahaya ring-1 ring-bahaya/30 hover:bg-bahaya-50",
};
const KELAS_UKURAN = { md: "min-h-12 px-5 text-base", sm: "min-h-11 px-4 text-sm" } as const;

export function kelasTombol({ varian = "utama", ukuran = "md", penuh }: { varian?: Varian; ukuran?: keyof typeof KELAS_UKURAN; penuh?: boolean } = {}) {
  return `inline-flex items-center justify-center gap-2 rounded-full font-bold transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 ${KELAS_VARIAN[varian]} ${KELAS_UKURAN[ukuran]}${penuh ? " w-full" : ""}`;
}

type PropsTombol = { varian?: Varian; ukuran?: keyof typeof KELAS_UKURAN; penuh?: boolean; ikon?: LucideIcon; memuat?: boolean; children: ReactNode; className?: string };

/** Tombol standar. Satu tombol "utama" per layar; sisanya "kedua"/"hantu". `href` membuatnya jadi tautan. */
export function Tombol({ varian, ukuran, penuh, ikon: Ikon, memuat, children, className = "", href, ...lain }: PropsTombol & ({ href: string } & Omit<ComponentProps<typeof Link>, "href" | "className" | "children"> | { href?: undefined } & Omit<ComponentProps<"button">, "className" | "children">)) {
  const kelas = `${kelasTombol({ varian, ukuran, penuh })} ${className}`.trim();
  const isi = (
    <>
      {memuat ? <Loader2 size={18} className="animate-spin" aria-hidden /> : Ikon && <Ikon size={18} aria-hidden />}
      {children}
    </>
  );
  if (href) return <Link href={href} className={kelas} {...(lain as Omit<ComponentProps<typeof Link>, "href">)}>{isi}</Link>;
  const b = lain as ComponentProps<"button">;
  return <button type="button" {...b} disabled={b.disabled || memuat} aria-busy={memuat || undefined} className={kelas}>{isi}</button>;
}

/**
 * Kolom isian dengan label, teks bantuan, dan pesan galat yang tersambung (aria-describedby).
 * Anak pertama (input/select/textarea/NumInput) otomatis mendapat id.
 */
export function Kolom({ label, bantuan, galat, children, className = "" }: { label: string; bantuan?: ReactNode; galat?: string; children: ReactElement<{ id?: string; "aria-describedby"?: string; "aria-invalid"?: boolean }>; className?: string }) {
  const id = useId();
  const idKet = bantuan || galat ? `${id}-ket` : undefined;
  const anak = isValidElement(children) ? cloneElement(children, { id: children.props.id ?? id, "aria-describedby": idKet, "aria-invalid": galat ? true : undefined }) : children;
  return (
    <div className={className}>
      <label htmlFor={children.props.id ?? id} className="label">{label}</label>
      {anak}
      {(bantuan || galat) && (
        <p id={idKet} className={`mt-1 text-caption ${galat ? "font-semibold text-bahaya" : "text-teks-3"}`}>{galat || bantuan}</p>
      )}
    </div>
  );
}

/** Isian rupiah: awalan "Rp", menerima "15.000" (titik ribuan). */
export function RupiahInput({ id, value, onChange, placeholder = "0", label, className = "", ...aria }: { id?: string; value: number; onChange: (n: number) => void; placeholder?: string; label?: string; className?: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) {
  return (
    <div className={`flex ${className}`}>
      <span aria-hidden className="grid place-items-center rounded-l-2xl border border-r-0 border-garis bg-kertas px-3 text-sm font-semibold text-teks-2">Rp</span>
      <NumInput id={id} label={label} {...aria} desimal={false} className="input rounded-l-none" value={value} onChange={onChange} placeholder={placeholder} />
    </div>
  );
}

/** Pilihan mode di dalam satu halaman (2–4 pilihan), mis. Kasir cepat / Rekap harian. */
export function Segmen<T extends string>({ label, pilihan, nilai, ubah }: { label: string; pilihan: { k: T; t: string; ikon?: LucideIcon }[]; nilai: T; ubah: (k: T) => void }) {
  return (
    <div role="tablist" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-kertas p-1 lg:max-w-xl">
      {pilihan.map(({ k, t, ikon: Ikon }) => (
        <button key={k} type="button" role="tab" aria-selected={nilai === k} onClick={() => ubah(k)} className={`flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-bold transition-colors ${nilai === k ? "bg-white text-tinta shadow-lembut" : "text-teks-2 hover:text-tinta"}`}>
          {Ikon && <Ikon size={16} aria-hidden />}
          {t}
        </button>
      ))}
    </div>
  );
}

/** Chip pilihan/filter. Gaya terpilih sama di seluruh app (.chip-aktif). */
export function Chip({ aktif, children, className = "", ...lain }: { aktif?: boolean; children: ReactNode; className?: string } & Omit<ComponentProps<"button">, "className">) {
  return (
    <button type="button" aria-pressed={aktif} {...lain} className={`chip ${aktif ? "chip-aktif" : "text-teks-2"} ${className}`}>
      {children}
    </button>
  );
}

type Nada = "sukses" | "peringatan" | "bahaya" | "netral" | "info";
const KELAS_NADA: Record<Nada, string> = {
  sukses: "bg-sukses-50 text-sukses",
  peringatan: "bg-peringatan-50 text-peringatan",
  bahaya: "bg-bahaya-50 text-bahaya",
  netral: "bg-kertas text-teks-2",
  info: "bg-brand-50 text-brand-700",
};

/** Label status kecil: Lunas, DP, Belum bayar, NON-HALAL, dll. */
export function Lencana({ nada = "netral", children }: { nada?: Nada; children: ReactNode }) {
  return <span className={`inline-flex max-w-full shrink-0 items-center gap-1 rounded-xl px-2 py-0.5 text-caption font-bold ${KELAS_NADA[nada]}`}>{children}</span>;
}

const IKON_NADA: Record<Nada, LucideIcon> = { sukses: CheckCircle2, peringatan: AlertTriangle, bahaya: XCircle, netral: Info, info: Info };

/** Kotak pesan di dalam halaman (peringatan, galat, info). Untuk kabar sesaat pakai toast. */
export function Kotak({ nada = "info", judul, children, aksi, role }: { nada?: Nada; judul?: string; children?: ReactNode; aksi?: ReactNode; role?: "alert" | "status" | "note" }) {
  const Ikon = IKON_NADA[nada];
  return (
    <div role={role ?? (nada === "bahaya" ? "alert" : "note")} className={`flex gap-2.5 rounded-2xl px-3.5 py-3 text-sm ${KELAS_NADA[nada]}`}>
      <Ikon size={18} className="mt-px shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        {judul && <p className="font-bold">{judul}</p>}
        {children && <div className={judul ? "mt-0.5" : undefined}>{children}</div>}
        {aksi && <div className="mt-2">{aksi}</div>}
      </div>
    </div>
  );
}

/** Keadaan kosong: belum ada data. Selalu beri satu aksi yang jelas. */
export function Kosong({ ikon: Ikon, judul, teks, aksi }: { ikon?: LucideIcon; judul: string; teks?: ReactNode; aksi?: ReactNode }) {
  return (
    <div className="kartu flex flex-col items-center gap-2 p-6 text-center">
      {Ikon && <Ikon size={28} strokeWidth={1.75} className="text-teks-3" aria-hidden />}
      <p className="font-bold">{judul}</p>
      {teks && <p className="text-sm text-teks-2">{teks}</p>}
      {aksi && <div className="mt-2">{aksi}</div>}
    </div>
  );
}

/** Tombol aksi di kanan judul halaman (Header kanan). Satu gaya untuk semua halaman. */
export function AksiJudul({ ikon: Ikon, children, href, onClick, label, utama }: { ikon?: LucideIcon; children: ReactNode; href?: string; onClick?: () => void; label?: string; /** Aksi membuat data baru (+ Tambah) di halaman daftar: oranye. Pindah halaman/atur: putih. */ utama?: boolean }) {
  const kelas = `flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition active:scale-[.98] ${utama ? "bg-brand-600 text-white hover:bg-brand-700" : "bg-white text-tinta ring-1 ring-garis active:bg-kertas"}`;
  const isi = <>{Ikon && <Ikon size={16} aria-hidden className={utama ? undefined : "text-brand-700"} />}{children}</>;
  return href ? <Link href={href} aria-label={label} className={kelas}>{isi}</Link> : <button type="button" onClick={onClick} aria-label={label} className={kelas}>{isi}</button>;
}

/** Angka ringkasan dalam kartu kecil. */
export function KartuStat({ label, nilai, nada, kecil }: { label: string; nilai: ReactNode; nada?: "sukses" | "bahaya"; kecil?: ReactNode }) {
  return (
    <div className="kartu p-3">
      <p className="text-caption text-teks-2">{label}</p>
      <p className={`text-lg font-extrabold leading-tight ${nada === "sukses" ? "text-sukses" : nada === "bahaya" ? "text-bahaya" : ""}`}>{typeof nilai === "string" ? <AngkaMuat teks={nilai} /> : nilai}</p>
      {kecil && <p className="text-caption text-teks-3">{kecil}</p>}
    </div>
  );
}

/** Harga jual dibagi dua: bagian modal dan bagian untung. Rugi = seluruh bilah merah. */
export function BilahModal({ modal, jual, tebal }: { modal: number; jual: number; tebal?: boolean }) {
  if (!(jual > 0)) return null;
  const p = Math.min(100, Math.max(0, (modal / jual) * 100));
  return (
    <span role="img" aria-label={modal > jual ? "Modal melebihi harga jual" : `Modal ${Math.round(p)}% dari harga jual, untung ${Math.round(100 - p)}%`} className={`flex w-full gap-0.5 overflow-hidden rounded-full ${tebal ? "h-2.5" : "h-1.5"}`}>
      <span className={modal > jual ? "bg-bahaya" : "bg-garis-kuat"} style={{ width: `${p}%` }} />
      <span className="flex-1 bg-untung" />
    </span>
  );
}
