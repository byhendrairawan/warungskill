"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TAB = [
  { href: "/jualan", t: "Jualan" },
  { href: "/jualan/pengeluaran", t: "Pengeluaran" },
  { href: "/jualan/laporan", t: "Laporan" },
];

/** Tab pembukuan: catat uang masuk, uang keluar, lalu lihat laporannya */
export function TabJualan() {
  const path = usePathname();
  return (
    <nav aria-label="Pembukuan" className="-mt-1 mb-4 grid grid-cols-3 gap-1 rounded-full bg-kertas p-1">
      {TAB.map(({ href, t }) => {
        const aktif = path === href;
        return (
          <Link key={href} href={href} aria-current={aktif ? "page" : undefined} className={`flex min-h-10 items-center justify-center rounded-full text-sm font-bold transition-colors ${aktif ? "bg-white text-tinta shadow-lembut" : "text-tinta/65 active:bg-white/60"}`}>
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
