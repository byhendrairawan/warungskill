"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const TAB = [
  { href: "/jualan", t: "Jualan" },
  { href: "/jualan/pesanan", t: "Pesanan PO" },
  { href: "/jualan/pelanggan", t: "Pelanggan" },
  { href: "/jualan/stok", t: "Stok" },
  { href: "/jualan/pengeluaran", t: "Pengeluaran" },
  { href: "/jualan/laporan", t: "Laporan" },
];

/** Tab usaha harian: catat jualan, pesanan, pelanggan, stok, uang keluar, lalu laporannya */
export function TabJualan() {
  const path = usePathname();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    // Gulir tab aktif ke tengah supaya selalu terlihat di HP kecil
    ref.current?.querySelector<HTMLElement>("[aria-current=page]")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [path]);
  return (
    <nav ref={ref} aria-label="Usaha harian" className="gulir-x -mx-4 -mt-1 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
      {TAB.map(({ href, t }) => {
        const aktif = path === href || (href !== "/jualan" && path.startsWith(href + "/") && !TAB.some((x) => x.href !== href && x.href.length > href.length && path.startsWith(x.href)));
        return (
          <Link key={href} href={href} aria-current={aktif ? "page" : undefined} className={`flex min-h-10 shrink-0 items-center justify-center rounded-full px-4 text-sm font-bold whitespace-nowrap transition-colors ${aktif ? "bg-brand-900 text-white" : "bg-white text-tinta/75 shadow-lembut active:bg-kertas"}`}>
            {t}
          </Link>
        );
      })}
    </nav>
  );
}

/** Tabel belum dibuat di database (migrasi belum dijalankan) */
export const tabelBelumAda = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || /does not exist|could not find the table/i.test(e.message ?? ""));
