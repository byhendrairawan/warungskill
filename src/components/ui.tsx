"use client";
import Link from "next/link";
import { type ResepKartu } from "@/data/kategori";
import { hitungResep, rupiah, type HargaOverride } from "@/lib/hitung";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ketikAngka, letakKursor, tampilAngka } from "@/lib/satuan";
import { X, LockKeyhole, CheckCircle2, CloudOff, RotateCw, type LucideIcon } from "lucide-react";
import { fotoResep } from "@/data/foto-resep";
import { AngkaMuat } from "@/components/AngkaMuat";
import { hurufDepan } from "@/lib/nama";
import { useFotoGagal } from "@/lib/foto-gagal";
import { ALAS, ilustrasiResep } from "@/lib/ilustrasi";
import { LINK_BELI } from "@/lib/lisensi";

/** Foto resep, atau ilustrasi jenis masakannya bila fotonya belum ada (lib/ilustrasi.ts) */
export function FotoResep({ r, className = "", besar, prioritas }: { r: ResepKartu; className?: string; besar?: boolean; prioritas?: boolean }) {
  const asli = fotoResep(r.slug);
  if (asli) {
    // Daftar & kartu memakai foto mini 320px (dibuat otomatis saat build), detail memakai foto asli.
    const src = besar ? asli : asli.replace("/resep/", "/resep/kecil/");
    const cepat = besar || prioritas;
    return <img src={src} alt={besar ? r.nama : ""} loading={cepat ? "eager" : "lazy"} fetchPriority={cepat ? "high" : "auto"} decoding="async" width={besar ? 1024 : 160} height={besar ? 768 : 160} className={`bg-kertas object-cover ${className}`} />;
  }
  const gambar = ilustrasiResep(r);
  return (
    <span className={`grid place-items-center overflow-hidden ${ALAS[gambar]} ${className}`} aria-hidden>
      <img src={`/ilustrasi/${gambar}.svg`} alt="" loading={besar || prioritas ? "eager" : "lazy"} decoding="async" width={120} height={100} className={`object-contain ${besar ? "h-[78%] max-w-[70%]" : "size-[88%]"}`} />
    </span>
  );
}

export function KartuResep({ r, harga, prioritas }: { r: ResepKartu; harga: HargaOverride; prioritas?: boolean }) {
  const h = hitungResep(r, harga);
  return (
    <Link href={`/resep/${r.slug}`} className="group flex flex-col gap-1.5 [content-visibility:auto] [contain-intrinsic-size:auto_240px]">
      <span className="relative block aspect-[11/10] overflow-hidden rounded-3xl shadow-lembut">
        <FotoResep r={r} prioritas={prioritas} className="size-full transition duration-300 group-active:scale-[1.03]" />
        {r.nonHalal && <span className="absolute left-2 top-2 rounded-lg bg-bahaya px-1.5 py-0.5 text-caption font-bold text-white">NON-HALAL</span>}
        <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] rounded-2xl bg-white/95 px-2 py-1 text-sm font-extrabold text-untung shadow-sm">+{rupiah(h.untungPerPorsi)}<span className="text-caption font-semibold whitespace-nowrap text-teks-3">/{r.satuan}</span></span>
      </span>
      <span className="line-clamp-2 text-base font-bold leading-snug">{r.nama}</span>
      <span className="-mt-0.5 text-caption text-teks-2">
        <span className="inline-block">Modal {rupiah(h.hppPerPorsi)},</span> <span className="inline-block">jual {rupiah(r.hargaJual)}</span>
        <span className="block text-teks-3">{r.durasiMenit} menit · {r.kesulitan}{r.asal ? ` · ${r.asal}` : ""}</span>
      </span>
    </Link>
  );
}

export function Stat({ label, nilai, warna = "text-tinta", kecil }: { label: string; nilai: string; warna?: string; kecil?: string }) {
  return (
    <div className="rounded-2xl bg-brand-50 p-3">
      <p className="text-caption text-teks-2">{label}</p>
      <p className={`text-lg font-extrabold leading-tight ${warna}`}><AngkaMuat teks={nilai} /></p>
      {kecil && <p className="text-caption text-teks-3">{kecil}</p>}
    </div>
  );
}

export function PerluMasuk({
  pesan,
  manfaat = ["Data tersimpan aman di akunmu", "Bisa dibuka dari HP dan laptop", "Masuk dengan email & kata sandi akun pembelianmu"],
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
      <Ikon size={28} strokeWidth={1.75} className="text-brand-700" aria-hidden />
      <h2 className="mt-3 text-xl font-bold leading-snug">{pesan}</h2>
      <ul className="mt-3 space-y-2">
        {manfaat.map((m) => (
          <li key={m} className="flex items-start gap-2 text-sm text-teks-2">
            <CheckCircle2 size={18} className="mt-px shrink-0 text-untung" />
            {m}
          </li>
        ))}
      </ul>
      <Link href={`/masuk?mode=masuk&lanjut=${lanjut}`} className="tombol mt-5 w-full">Masuk</Link>
      {LINK_BELI && (
        <p className="mt-3 text-center text-sm text-teks-2">
          Belum punya akses?{" "}
          <a href={LINK_BELI} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center px-1 font-bold text-brand-700 underline-offset-2 hover:underline">Beli di sini</a>
        </p>
      )}
    </div>
  );
}

/** Pengganti isi halaman saat data gagal dimuat: pesan jelas + tombol coba lagi (bukan daftar kosong yang menyesatkan). */
export function GagalMuat({ pesan, onUlang }: { pesan: string; onUlang?: () => void }) {
  return (
    <div role="alert" className="kartu flex flex-col items-center gap-2 p-5 text-center">
      <CloudOff size={32} strokeWidth={1.75} className="text-brand-700" aria-hidden />
      <p className="text-sm text-teks-2">{pesan}</p>
      {onUlang && (
        <button type="button" onClick={onUlang} className="tombol-2 mt-1">
          <RotateCw size={16} /> Coba lagi
        </button>
      )}
    </div>
  );
}

export function Memuat() {
  return (
    <div className="space-y-3" role="status" aria-label="Memuat">
      {[0, 1, 2].map((i) => (
        <div key={i} className="kilau h-20 rounded-2xl" style={{ animationDelay: `${i * 120}ms` }} />
      ))}
    </div>
  );
}

/** Foto menu jualan; bila belum ada foto, tampilkan emoji pilihan pemilik atau huruf depan nama menu */
export function FotoMenu({ m, besar }: { m: { nama: string; foto_url: string | null; emoji: string | null }; besar?: boolean }) {
  const uk = besar ? "size-16 rounded-2xl text-2xl" : "size-12 rounded-2xl text-lg";
  const foto = useFotoGagal(m.foto_url);
  if (m.foto_url && !foto.gagal) return <img {...foto.props} src={m.foto_url} alt="" loading="lazy" decoding="async" className={`${uk} shrink-0 bg-kertas object-cover`} />;
  const emoji = m.emoji && m.emoji !== "🍽️" ? m.emoji : null;
  return (
    <span aria-hidden className={`${uk} grid shrink-0 place-items-center bg-brand-100 font-extrabold text-brand-700`}>
      {emoji ?? hurufDepan(m.nama)}
    </span>
  );
}

/**
 * Kolom angka yang menerima koma desimal gaya Indonesia ("0,5", "1.500").
 * <input type="number"> di Chrome Android menolak koma pada sebagian keyboard dan diam-diam mengosongkan nilai,
 * jadi dipakai type="text" + inputMode="decimal" dengan teks lokal selama mengetik.
 */
export function NumInput({
  value,
  onChange,
  className = "input",
  placeholder,
  label,
  desimal = true,
  ...lain
}: {
  value: number;
  onChange: (n: number) => void;
  className?: string;
  placeholder?: string;
  /** Nama kolom untuk pembaca layar. Boleh dikosongkan bila kolom sudah punya <label htmlFor>. */
  label?: string;
  desimal?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type" | "inputMode" | "className" | "placeholder">) {
  const [teks, setTeks] = useState(() => tampilAngka(value));
  // Kursor dipasang ulang setelah titik ribuan bergeser. `ketuk` naik tiap ketikan, juga saat teksnya kembali sama.
  const kursor = useRef<{ el: HTMLInputElement; ke: number } | null>(null);
  const [ketuk, setKetuk] = useState(0);
  useLayoutEffect(() => {
    const k = kursor.current;
    kursor.current = null;
    if (k && document.activeElement === k.el) k.el.setSelectionRange(k.ke, k.ke);
  }, [ketuk]);
  // Nilai berubah dari luar (mis. pilih bahan katalog): ikuti, kecuali sedang mengetik angka yang sama
  useEffect(() => {
    setTeks((t) => (ketikAngka(t, desimal).nilai === value && (t !== "" || !value) ? t : tampilAngka(value)));
  }, [value, desimal]);
  return (
    <input
      autoComplete="off"
      {...lain}
      type="text"
      inputMode={desimal ? "decimal" : "numeric"}
      aria-label={label ?? lain["aria-label"]}
      className={className}
      placeholder={placeholder}
      value={teks}
      onFocus={(e) => {
        // Desimal: titik ribuan dilepas selama mengetik, supaya "1.500" ditambah "0" tidak terbaca 1,5
        if (desimal && /\.\d{3}/.test(teks)) setTeks(teks.replace(/\./g, ""));
        lain.onFocus?.(e);
      }}
      onBlur={(e) => {
        // Rapikan tampilan setelah selesai mengetik: "200000" jadi "200.000",
        // memakai nilai yang benar-benar tersimpan: halaman boleh membatasi (mis. komisi paling besar 90%).
        setTeks(tampilAngka(value));
        lain.onBlur?.(e);
      }}
      onChange={(e) => {
        const el = e.target;
        const h = ketikAngka(el.value, desimal);
        if (!desimal) kursor.current = { el, ke: letakKursor(h.teks, el.value.slice(0, el.selectionStart ?? el.value.length).replace(/\D/g, "").length) };
        setTeks(h.teks);
        setKetuk((n) => n + 1);
        if (Number.isFinite(h.nilai)) onChange(h.nilai);
      }}
    />
  );
}

/** Lembar bawah (bottom sheet) untuk filter & pilihan tambahan. Memakai <dialog> bawaan: fokus terkunci & tombol Esc menutup. */
export function LembarBawah({ buka, tutup, judul, children, kaki }: { buka: boolean; tutup: () => void; judul: string; children: React.ReactNode; kaki?: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (buka && !d.open) d.showModal();
    if (!buka && d.open) d.close();
  }, [buka]);
  return (
    <dialog
      ref={ref}
      onClose={tutup}
      onClick={(e) => e.target === e.currentTarget && tutup()}
      aria-label={judul}
      className="lembar m-0 mt-auto w-full max-w-none bg-transparent p-0 lg:m-auto lg:w-[min(36rem,92vw)] backdrop:bg-brand-900/45 backdrop:backdrop-blur-[2px]"
    >
      <div className="mx-auto max-h-[85dvh] max-w-xl overflow-y-auto rounded-t-3xl bg-krem lg:rounded-3xl px-4 pt-2 pb-[max(16px,env(safe-area-inset-bottom))] text-tinta">
        <span aria-hidden className="mx-auto mb-2 block h-1.5 w-10 rounded-full bg-tinta/15" />
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">{judul}</h2>
          <button type="button" onClick={tutup} aria-label="Tutup" className="-mr-2 grid size-11 place-items-center rounded-full active:bg-kertas"><X size={20} /></button>
        </div>
        {children}
        {kaki && <div className="sticky bottom-0 -mx-4 mt-4 bg-krem px-4 pt-2">{kaki}</div>}
      </div>
    </dialog>
  );
}
