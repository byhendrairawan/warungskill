"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BookOpen, Calculator, Wallet, Sparkles } from "lucide-react";

const ITEMS = [
  { href: "/", label: "Beranda", icon: Home },
  { href: "/resep", label: "Resep", icon: BookOpen },
  { href: "/hpp", label: "HPP", icon: Calculator },
  { href: "/jualan", label: "Jualan", icon: Wallet },
  { href: "/alat", label: "Alat AI", icon: Sparkles },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Menu utama" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
      <ul className="pointer-events-auto mx-auto grid max-w-md grid-cols-5 gap-1 rounded-[28px] bg-brand-900 p-1.5 shadow-[0_10px_30px_rgb(43_26_18/.35)]">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const aktif = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={aktif ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[22px] text-[11px] font-bold transition-colors ${aktif ? "bg-brand-600 text-white" : "text-[#E6D6CB] hover:bg-white/10"}`}
              >
                <Icon size={22} strokeWidth={aktif ? 2.4 : 2} aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Header({ judul, kembali, kanan }: { judul: string; kembali?: string; kanan?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 -mx-4 mb-4 flex min-h-14 items-center gap-2 bg-krem/95 px-4 py-2 backdrop-blur">
      {kembali && (
        <Link href={kembali} aria-label="Kembali" className="-ml-1 grid size-11 place-items-center rounded-full bg-white shadow-lembut active:bg-kertas">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        </Link>
      )}
      <h1 className="flex-1 truncate text-xl font-extrabold">{judul}</h1>
      {kanan}
    </header>
  );
}
