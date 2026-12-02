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
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const aktif = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={aktif ? "page" : undefined}
                className={`flex flex-col items-center gap-1 pt-2 pb-2.5 text-xs font-semibold ${aktif ? "text-brand-700" : "text-tinta/65"}`}
              >
                <span className={`grid h-8 w-14 place-items-center rounded-full transition-colors ${aktif ? "bg-brand-100" : ""}`}>
                  <Icon size={22} strokeWidth={aktif ? 2.4 : 2} />
                </span>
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
        <Link href={kembali} aria-label="Kembali" className="-ml-2 grid size-10 place-items-center rounded-full hover:bg-black/5 active:bg-black/10">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        </Link>
      )}
      <h1 className="flex-1 truncate text-lg font-bold">{judul}</h1>
      {kanan}
    </header>
  );
}
