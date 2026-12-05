"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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
  const iAktif = ITEMS.findIndex(({ href }) => (href === "/" ? path === "/" : path.startsWith(href)));
  return (
    <nav aria-label="Menu utama" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 print:hidden pb-[max(12px,env(safe-area-inset-bottom))]">
      <ul className="pointer-events-auto relative mx-auto grid max-w-md grid-cols-5 gap-1 rounded-[28px] bg-brand-900 p-1.5 shadow-[0_10px_30px_rgb(43_26_18/.35)]">
        {/* Penanda menu aktif yang bergeser halus antar-menu */}
        <span
          aria-hidden
          className="gerak-pegas absolute top-1.5 bottom-1.5 left-1.5 w-[calc((100%-28px)/5)] rounded-[22px] bg-brand-600 shadow-[0_4px_14px_rgb(201_74_10/.45)] transition-[transform,opacity] duration-500"
          style={{ transform: `translateX(calc(${Math.max(iAktif, 0)} * (100% + 4px)))`, opacity: iAktif < 0 ? 0 : 1 }}
        />
        {ITEMS.map(({ href, label, icon: Icon }, i) => {
          const aktif = i === iAktif;
          return (
            <li key={href} className="relative">
              <Link
                href={href}
                aria-current={aktif ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[22px] text-[11px] font-bold transition-[color,transform] duration-200 active:scale-90 ${aktif ? "text-white" : "text-[#E6D6CB] hover:text-white"}`}
              >
                <Icon size={22} strokeWidth={aktif ? 2.4 : 2} aria-hidden className={`transition-transform duration-300 ${aktif ? "-translate-y-px scale-110" : ""}`} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** true bila halaman sudah digulir sedikit, untuk memberi bayangan tipis di bawah judul */
function useTergulir(batas = 4) {
  const [g, setG] = useState(false);
  useEffect(() => {
    const cek = () => setG(window.scrollY > batas);
    cek();
    window.addEventListener("scroll", cek, { passive: true });
    return () => window.removeEventListener("scroll", cek);
  }, [batas]);
  return g;
}

export function Header({ judul, kembali, kanan, diAtasFoto }: { judul: string; kembali?: string; kanan?: React.ReactNode; diAtasFoto?: boolean }) {
  const tergulir = useTergulir(diAtasFoto ? 220 : 4);
  // diAtasFoto: header transparan melayang di atas foto besar; judul baru muncul setelah foto lewat
  const transparan = diAtasFoto && !tergulir;
  return (
    <header
      className={`sticky top-0 z-30 -mx-4 flex min-h-14 items-center gap-2 px-4 pt-[max(8px,env(safe-area-inset-top))] pb-2 transition-[background-color,box-shadow] duration-300 ${diAtasFoto ? "-mb-[64px]" : "mb-4"} ${transparan ? "bg-transparent" : "bg-krem/90 backdrop-blur-md"} ${tergulir ? "shadow-[0_1px_0_var(--color-garis),0_6px_16px_rgb(80_40_10/.06)]" : ""}`}
    >
      {kembali && (
        <Link href={kembali} aria-label="Kembali" className="-ml-1 grid size-11 shrink-0 place-items-center rounded-full bg-white/95 shadow-lembut transition active:scale-90 active:bg-kertas">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        </Link>
      )}
      <h1 className={`flex-1 truncate text-xl font-extrabold transition-opacity duration-300 ${transparan ? "opacity-0" : ""}`}>{judul}</h1>
      {kanan}
    </header>
  );
}
