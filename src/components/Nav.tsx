"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { adaHalamanSebelumnya, catatHalaman } from "@/lib/riwayat";
import { useEffect, useState } from "react";
import { Heart, Search, ShieldCheck, UserRound, type LucideIcon } from "lucide-react";
import { IkonBukuResep, IkonCobek, IkonHitungHpp, IkonJalur, IkonKasir, IkonKelas, IkonLabelHarga, IkonTokoPonsel, IkonWarung } from "@/components/ikon";
import { useLisensi } from "@/components/GerbangLisensi";
import { Logo } from "@/components/Logo";

const ITEMS = [
  { href: "/", label: "Beranda", icon: IkonWarung },
  { href: "/resep", label: "Resep", icon: IkonBukuResep },
  { href: "/hpp", label: "HPP", icon: IkonHitungHpp },
  { href: "/jualan", label: "Jualan", icon: IkonKasir },
  { href: "/alat", label: "Alat", icon: IkonCobek },
];

export function BottomNav() {
  const path = usePathname();
  useEffect(() => {
    catatHalaman(path);
  }, [path]);
  const iAktif = ITEMS.findIndex(({ href }) => (href === "/" ? path === "/" : path.startsWith(href)));
  return (
    <nav aria-label="Menu utama" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 print:hidden lg:hidden pb-[max(12px,env(safe-area-inset-bottom))]">
      <ul className="pointer-events-auto relative mx-auto grid max-w-md grid-cols-5 gap-1 rounded-full bg-brand-900 p-1.5 shadow-angkat">
        {/* Penanda menu aktif yang bergeser halus antar-menu */}
        <span
          aria-hidden
          className="gerak-halus absolute top-1.5 bottom-1.5 left-1.5 w-[calc((100%-28px)/5)] rounded-full bg-brand-600 transition-[transform,opacity] duration-300"
          style={{ transform: `translateX(calc(${Math.max(iAktif, 0)} * (100% + 4px)))`, opacity: iAktif < 0 ? 0 : 1 }}
        />
        {ITEMS.map(({ href, label, icon: Icon }, i) => {
          const aktif = i === iAktif;
          return (
            <li key={href} className="relative">
              <Link
                href={href}
                aria-current={aktif ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-full text-[length:min(var(--text-caption),15px)] font-bold transition-[color,transform] duration-200 active:scale-90 ${aktif ? "text-white" : "text-nav-redup hover:text-white"}`}
              >
                <Icon size={25} aria-hidden className={`transition-transform duration-300 ${aktif ? "-translate-y-px" : "[--ikon-isi:var(--color-nav-isi)]"}`} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}


const LAINNYA = [
  { href: "/mentor", label: "Jalur Mentor", icon: IkonJalur },
  { href: "/cari", label: "Cari", icon: Search },
  { href: "/kelas", label: "Kelas & video", icon: IkonKelas },
  { href: "/toko-saya", label: "Toko online", icon: IkonTokoPonsel },
  { href: "/harga-bahan", label: "Harga bahan", icon: IkonLabelHarga },
  { href: "/favorit", label: "Resep favorit", icon: Heart },
  { href: "/akun", label: "Akun", icon: UserRound },
];

function cocok(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

/** Menu samping untuk layar lebar (laptop/desktop, ≥1024px). Di HP/tablet yang tampil menu bawah. */
export function SideNav() {
  const path = usePathname();
  const { admin } = useLisensi();
  const lainnya = admin ? [...LAINNYA, { href: "/admin", label: "Admin pembeli", icon: ShieldCheck }] : LAINNYA;
  const tautan = (href: string, label: string, Icon: LucideIcon) => {
    const aktif = cocok(path, href);
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={aktif ? "page" : undefined}
          className={`flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm font-bold transition-colors ${aktif ? "bg-brand-600 text-white" : "text-nav-redup hover:bg-white/10 hover:text-white"}`}
        >
          <Icon size={23} aria-hidden className={aktif ? undefined : "[--ikon-isi:var(--color-nav-isi)]"} />
          {label}
        </Link>
      </li>
    );
  };
  return (
    <nav aria-label="Menu utama" className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col gap-6 overflow-y-auto bg-brand-900 px-4 py-6 print:hidden lg:flex">
      <Link href="/" aria-label="WarungSkill, ke Beranda" className="flex min-h-11 items-center px-3"><Logo terang /></Link>
      <ul className="flex flex-col gap-1">{ITEMS.map(({ href, label, icon }) => tautan(href, label, icon))}</ul>
      <div>
        <p className="mb-2 px-3 text-sm font-semibold text-nav-redup/80">Lainnya</p>
        <ul className="flex flex-col gap-1">{lainnya.map(({ href, label, icon }) => tautan(href, label, icon))}</ul>
      </div>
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
  const router = useRouter();
  return (
    <header
      className={`sticky top-0 z-30 -mx-4 flex min-h-14 items-center gap-2 px-4 pt-[max(8px,env(safe-area-inset-top))] pb-2 transition-[background-color,box-shadow] duration-300 ${diAtasFoto ? "-mb-[64px]" : "mb-4"} ${transparan ? "bg-transparent" : "bg-krem/90 backdrop-blur-md"} ${tergulir ? "shadow-[0_1px_0_var(--color-garis),0_6px_16px_rgb(80_40_10/.06)]" : ""}`}
    >
      {kembali && (
        <Link
          href={kembali}
          aria-label="Kembali"
          onClick={(e) => {
            // Kembali ke halaman asal bila datang dari dalam app; bila dibuka langsung, ke halaman induk
            if (e.metaKey || e.ctrlKey || e.shiftKey || !adaHalamanSebelumnya()) return;
            e.preventDefault();
            router.back();
          }}
          className="-ml-1 grid size-11 shrink-0 place-items-center rounded-full bg-white/95 shadow-lembut transition active:scale-90 active:bg-kertas">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        </Link>
      )}
      <h1 className={`flex-1 truncate text-xl font-extrabold transition-opacity duration-300 ${transparan ? "opacity-0" : ""}`}>{judul}</h1>
      {kanan}
    </header>
  );
}
