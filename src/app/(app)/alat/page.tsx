import Link from "next/link";
import { Header } from "@/components/Nav";
import { IkonLabelKemasan, IkonOjol } from "@/components/ikon";
import { Store, Megaphone, ChefHat, MessagesSquare, Palette, Calculator, Tags, ChevronRight, ShoppingBasket, CalendarDays, ShieldCheck, Lightbulb, Target, FileBadge, PlayCircle, Refrigerator, type LucideIcon } from "lucide-react";

type Alat = { href: string; t: string; d: string; icon: LucideIcon; ai?: boolean };

// Dikelompokkan menurut pekerjaan pemilik warung, bukan menurut teknologinya. `ai` = memakai kuota AI harian.
const KELOMPOK: { judul: string; isi: Alat[] }[] = [
  {
    judul: "Promosi",
    isi: [
      { href: "/alat/desain", t: "Studio Promosi", d: "Gambar promo, PO, paket, dan menu hari ini", icon: Palette },
      { href: "/alat/konten", t: "Caption & Ide Video", d: "Untuk Instagram, TikTok, dan status WA", icon: Megaphone, ai: true },
      { href: "/alat/kalender", t: "Kalender Konten 30 Hari", d: "Mau posting apa besok, termasuk hari besar", icon: CalendarDays },
      { href: "/alat/nama-usaha", t: "Cari Nama Usaha", d: "Ide nama dan tagline", icon: Store, ai: true },
    ],
  },
  {
    judul: "Harga & untung",
    isi: [
      { href: "/hpp", t: "Kalkulator HPP", d: "Modal, harga jual, dan balik modal", icon: Calculator },
      { href: "/alat/harga-jual", t: "Harga Ojol, Reseller & Paket", d: "Harga GoFood/GrabFood, titip jual, paket hemat", icon: IkonOjol },
      { href: "/harga-bahan", t: "Harga Bahan", d: "Per wilayah, atau dari struk belanja", icon: Tags },
      { href: "/jualan/target", t: "Target Harian", d: "Mau untung segini, harus jual berapa porsi", icon: Target },
      { href: "/alat/ide-usaha", t: "Ide Usaha dari Modal", d: "Punya modal sekian, cocok jualan apa", icon: Lightbulb },
    ],
  },
  {
    judul: "Dapur & kemasan",
    isi: [
      { href: "/alat/belanja", t: "Belanja Gabungan", d: "Satu daftar belanja untuk beberapa menu", icon: ShoppingBasket },
      { href: "/resep/dari-bahan", t: "Masak dari Bahan di Rumah", d: "Centang bahan yang ada, muncul resepnya", icon: Refrigerator },
      { href: "/alat/label", t: "Label Kemasan", d: "Komposisi, kedaluwarsa, dan nomor PIRT", icon: IkonLabelKemasan },
    ],
  },
  {
    judul: "Izin usaha",
    isi: [
      { href: "/alat/izin", t: "Panduan Izin Usaha", d: "Cara urus NIB, PIRT, dan halal", icon: FileBadge },
      { href: "/alat/halal", t: "Asisten Halal", d: "Cek bahan berisiko dan syarat self-declare", icon: ShieldCheck },
    ],
  },
  {
    judul: "Tanya & belajar",
    isi: [
      { href: "/alat/mentor", t: "Mentor Bisnis Kuliner", d: "Tanya soal harga, promosi, atau jualan sepi", icon: MessagesSquare, ai: true },
      { href: "/alat/tanya-resep", t: "Tanya Resep", d: "Ganti bahan, tekan modal, ubah porsi", icon: ChefHat, ai: true },
      { href: "/kelas/video", t: "Video Singkat", d: "Ojol, rating, promo, sambal, pentol, dimsum", icon: PlayCircle },
    ],
  },
];

export default function HalamanAlat() {
  return (
    <main>
      <Header judul="Alat" />
      <div className="md:columns-2 md:gap-6">
        {KELOMPOK.map(({ judul, isi }) => (
          <section key={judul} aria-label={judul} className="mb-6 break-inside-avoid">
            <h2 className="mb-2 text-lg font-extrabold">{judul}</h2>
            <ul className="kartu divide-y divide-garis overflow-hidden">
              {isi.map(({ href, t, d, icon: Icon, ai }) => (
                <li key={href}>
                  <Link href={href} className="kartu-tekan flex min-h-16 items-center gap-3.5 px-4 py-2.5">
                    <Icon size={22} strokeWidth={1.9} className="shrink-0 text-brand-700" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block font-bold leading-snug">{t}{ai && <span className="ml-1.5 text-caption font-semibold text-teks-3">pakai AI</span>}</span>
                      <span className="block text-caption text-teks-2">{d}</span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-teks-3" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
