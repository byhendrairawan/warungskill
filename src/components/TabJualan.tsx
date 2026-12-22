"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BarChart3, ChartScatter, ChevronDown, ChevronRight, Package, Receipt, Settings2, Target, Users } from "lucide-react";
import { LembarBawah } from "@/components/ui";

/** Tiga tab yang dipakai tiap hari; sisanya di lembar "Lainnya" supaya muat tanpa geser di HP kecil */
const TAB = [
  { href: "/jualan", t: "Jualan" },
  { href: "/jualan/pesanan", t: "Pesanan" },
  { href: "/jualan/laporan", t: "Laporan" },
];
const LAIN: { href: string; t: string; pendek?: string; d: string; icon: typeof Users }[] = [
  { href: "/jualan/pelanggan", t: "Pelanggan", d: "Nomor WA, pelanggan setia, kirim promo", icon: Users },
  { href: "/jualan/stok", t: "Stok", d: "Bahan menipis & daftar belanja", icon: Package },
  { href: "/jualan/pengeluaran", t: "Pengeluaran", pendek: "Keluar", d: "Belanja, gas, sewa, gaji", icon: Receipt },
  { href: "/jualan/menu", t: "Menu jualan", pendek: "Menu", d: "Nama, harga jual & modal tiap menu", icon: Settings2 },
  { href: "/jualan/target", t: "Target", d: "Mau untung segini, jual berapa porsi", icon: Target },
  { href: "/jualan/analisis", t: "Analisis menu", pendek: "Analisis", d: "Menu laris vs menu paling untung", icon: ChartScatter },
];

const cocok = (path: string, href: string) => path === href || path.startsWith(href + "/");

/** Tab usaha harian: catat jualan, pesanan, laporan, dan menu lain (pelanggan, stok, pengeluaran, ...) */
export function TabJualan() {
  const path = usePathname();
  const [buka, setBuka] = useState(false);
  const lainAktif = LAIN.find((x) => cocok(path, x.href));
  // Ukuran huruf mengikuti lebar layar, supaya nama tab tetap utuh saat huruf HP diperbesar
  const kelas = (aktif: boolean) => `chip min-h-11 min-w-0 flex-auto justify-center px-[8px] text-[length:clamp(12px,3.6vw,.875rem)] max-[359px]:px-[5px] ${aktif ? "chip-aktif" : "text-teks-2 active:bg-kertas"}`;
  return (
    <nav aria-label="Usaha harian" className="-mt-1 mb-4 flex gap-[6px] max-[359px]:gap-[4px]">
      {TAB.map(({ href, t }) => {
        const aktif = !lainAktif && (href === "/jualan" ? path === "/jualan" : cocok(path, href));
        return (
          <Link key={href} href={href} aria-current={aktif ? "page" : undefined} className={kelas(aktif)}>
            <span className="truncate">{t}</span>
          </Link>
        );
      })}
      <button type="button" onClick={() => setBuka(true)} aria-haspopup="dialog" aria-current={lainAktif ? "page" : undefined} className={`${kelas(!!lainAktif)} gap-0.5`}>
        <span className="truncate">{lainAktif ? (lainAktif.pendek ?? lainAktif.t) : "Lainnya"}</span>
        <ChevronDown size={16} aria-hidden className="shrink-0" />
      </button>
      <LembarBawah buka={buka} tutup={() => setBuka(false)} judul="Menu usaha lainnya">
        <ul className="mt-1 divide-y divide-garis">
          {LAIN.map(({ href, t, d, icon: Ikon }) => {
            const aktif = cocok(path, href);
            return (
              <li key={href}>
                <Link href={href} onClick={() => setBuka(false)} aria-current={aktif ? "page" : undefined} className="flex min-h-14 items-center gap-3 py-2.5">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${aktif ? "bg-brand-600 text-white" : "bg-brand-50 text-brand-700"}`}><Ikon size={20} aria-hidden /></span>
                  <span className="min-w-0 flex-1"><span className="block font-bold">{t}</span><span className="block text-caption text-teks-2">{d}</span></span>
                  <ChevronRight size={18} aria-hidden className="text-teks-3" />
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/jualan/laporan/kur" onClick={() => setBuka(false)} className="mt-2 flex min-h-11 items-center gap-2 text-sm font-bold text-brand-700"><BarChart3 size={16} aria-hidden />Laporan PDF untuk ajukan KUR</Link>
      </LembarBawah>
    </nav>
  );
}

/** Tabel belum dibuat di database (migrasi belum dijalankan) */
export const tabelBelumAda = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || /does not exist|could not find the table/i.test(e.message ?? ""));
