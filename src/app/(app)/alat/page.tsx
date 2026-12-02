import Link from "next/link";
import { Header } from "@/components/Nav";
import { Store, Megaphone, ChefHat, MessagesSquare, Palette, Calculator, Tags, ChevronRight } from "lucide-react";

const ALAT = [
  { href: "/alat/nama-usaha", t: "Cari Nama Usaha", d: "Nama + tagline yang gampang diingat", icon: Store, c: "#8B5CF6", ai: true },
  { href: "/alat/konten", t: "Bikin Caption & Ide Video", d: "Caption IG/WA, hook video pendek, hashtag", icon: Megaphone, c: "#EC4899", ai: true },
  { href: "/alat/desain", t: "Desain Promosi", d: "Postingan, status WA, brosur, label stiker", icon: Palette, c: "#F97316", ai: true },
  { href: "/alat/tanya-resep", t: "Tanya Resep", d: "Ganti bahan, tekan modal, ubah porsi", icon: ChefHat, c: "#16A34A", ai: true },
  { href: "/alat/mentor", t: "Mentor Bisnis Kuliner", d: "Tanya strategi jualan kapan saja", icon: MessagesSquare, c: "#0EA5E9", ai: true },
  { href: "/hpp", t: "Kalkulator HPP", d: "Modal, harga jual & balik modal", icon: Calculator, c: "#1F7A4D" },
  { href: "/harga-bahan", t: "Harga Bahan", d: "Sesuaikan dengan pasar di kotamu", icon: Tags, c: "#F5B400" },
];

export default function Alat() {
  return (
    <main>
      <Header judul="Alat Bantu" />
      <ul className="space-y-2">
        {ALAT.map(({ href, t, d, icon: Icon, c, ai }) => (
          <li key={href}>
            <Link href={href} className="kartu flex items-center gap-3 p-4 transition hover:ring-brand-200">
              <div className="grid size-11 shrink-0 place-items-center rounded-xl" style={{ background: c + "1F", color: c }}><Icon size={22} /></div>
              <div className="flex-1">
                <p className="font-bold">{t} {ai && <span className="ml-1 rounded bg-kunyit-100 px-1.5 py-0.5 text-[10px] font-bold text-kunyit-500 align-middle">AI</span>}</p>
                <p className="text-xs text-tinta/60">{d}</p>
              </div>
              <ChevronRight size={18} className="text-tinta/40" />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
