import Link from "next/link";
import { Header } from "@/components/Nav";
import { Store, Megaphone, ChefHat, MessagesSquare, Palette, Calculator, Tags, Bike, ChevronRight, ShoppingBasket, CalendarDays, Sticker, ShieldCheck, Lightbulb, Target, FileBadge, PlayCircle, Refrigerator } from "lucide-react";

const ALAT = [
  { href: "/alat/nama-usaha", t: "Cari Nama Usaha", d: "Nama + tagline yang gampang diingat", icon: Store, ai: true },
  { href: "/alat/konten", t: "Bikin Caption & Ide Video", d: "Caption IG/WA, hook video pendek, hashtag", icon: Megaphone, ai: true },
  { href: "/alat/desain", t: "Studio Promosi", d: "Promo, PO, paket, menu hari ini + caption", icon: Palette, ai: true },
  { href: "/alat/kalender", t: "Kalender Konten 30 Hari", d: "Rencana posting harian + paket musiman (Lebaran, Natal, dll.)", icon: CalendarDays, ai: true },
  { href: "/alat/tanya-resep", t: "Tanya Resep", d: "Ganti bahan, tekan modal, ubah porsi", icon: ChefHat, ai: true },
  { href: "/alat/mentor", t: "Mentor Bisnis Kuliner", d: "Tanya strategi jualan kapan saja", icon: MessagesSquare, ai: true },
  { href: "/alat/ide-usaha", t: "Ide Usaha dari Modal", d: "Punya modal sekian, cocok jualan apa", icon: Lightbulb },
  { href: "/jualan/target", t: "Target Harian", d: "Mau untung segini, harus jual berapa porsi", icon: Target },
  { href: "/hpp", t: "Kalkulator HPP", d: "Modal, harga jual & balik modal", icon: Calculator },
  { href: "/alat/harga-jual", t: "Harga Ojol, Reseller & Paket", d: "Harga GoFood/GrabFood, titip jual, paket hemat", icon: Bike },
  { href: "/alat/belanja", t: "Belanja Gabungan", d: "Satu daftar belanja untuk beberapa menu", icon: ShoppingBasket },
  { href: "/alat/label", t: "Label Kemasan", d: "Komposisi, kedaluwarsa, P-IRT, siap cetak stiker", icon: Sticker },
  { href: "/alat/halal", t: "Asisten Halal Self-Declare", d: "Cek bahan berisiko & syarat sertifikat halal gratis", icon: ShieldCheck },
  { href: "/alat/izin", t: "Panduan Izin Usaha", d: "NIB, PIRT & halal gratis, langkah demi langkah", icon: FileBadge },
  { href: "/harga-bahan", t: "Harga Bahan", d: "Per wilayah, atau langsung dari struk belanja", icon: Tags },
  { href: "/resep/dari-bahan", t: "Masak dari Bahan di Rumah", d: "Centang bahan yang ada, muncul resepnya", icon: Refrigerator },
  { href: "/kelas/video", t: "Video Singkat", d: "Ojol, rating, promo, sambal, pentol, dimsum", icon: PlayCircle },
];

export default function Alat() {
  const ai = ALAT.filter((x) => x.ai);
  const [utama, ...lainAi] = [ai.find((x) => x.href === "/alat/mentor")!, ...ai.filter((x) => x.href !== "/alat/mentor")];
  const UtamaIkon = utama.icon;
  return (
    <main>
      <Header judul="Alat Bantu" />
      <section aria-labelledby="judul-ai" className="mb-7">
        <h2 id="judul-ai" className="text-lg font-extrabold">Asisten AI</h2>
        <p className="mb-3 text-xs text-tinta/70">Tulis, rancang, dan tanya apa saja soal usahamu</p>
        <Link href={utama.href} className="relative flex items-center gap-3.5 overflow-hidden rounded-[24px] bg-brand-900 p-4 text-white shadow-angkat transition active:scale-[.99]">
          <span aria-hidden className="pointer-events-none absolute -top-12 -right-8 size-36 rounded-full bg-brand-600/40 blur-2xl" />
          <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-600 shadow-[0_4px_14px_rgb(201_74_10/.45)]"><UtamaIkon size={24} aria-hidden /></span>
          <span className="relative flex-1">
            <span className="block font-extrabold">{utama.t}</span>
            <span className="block text-xs text-white/70">{utama.d}</span>
          </span>
          <ChevronRight size={20} className="relative text-white/70" />
        </Link>
        <ul className="mt-2.5 grid grid-cols-2 gap-2.5 md:grid-cols-3">
          {lainAi.map((x, i) => <Ubin key={x.href} {...x} lebar={i === lainAi.length - 1 && lainAi.length % 2 === 1} />)}
        </ul>
      </section>
      <section aria-labelledby="judul-hitung" className="mb-6">
        <h2 id="judul-hitung" className="text-lg font-extrabold">Hitung, rencana & belajar</h2>
        <p className="mb-3 text-xs text-tinta/70">Pastikan setiap porsi tetap untung dan siap dijual</p>
        <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
          {ALAT.filter((x) => !x.ai).map((x, i, a) => <Ubin key={x.href} {...x} lebar={i === a.length - 1 && a.length % 2 === 1} />)}
        </ul>
      </section>
    </main>
  );
}

/** Ubin alat; ubin terakhir yang sendirian dibuat selebar baris (ikon di kiri) supaya grid tidak bolong */
function Ubin({ href, t, d, icon: Icon, lebar }: (typeof ALAT)[number] & { lebar?: boolean }) {
  return (
    <li className={lebar ? "col-span-2" : ""}>
      <Link href={href} className={`kartu kartu-tekan flex h-full gap-2 p-3.5 ${lebar ? "items-center gap-3" : "flex-col"}`}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon size={20} strokeWidth={2} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold leading-snug">{t}</span>
          <span className="mt-0.5 line-clamp-2 block text-xs text-tinta/70">{d}</span>
        </span>
        {lebar && <ChevronRight size={18} className="shrink-0 text-tinta/45" />}
      </Link>
    </li>
  );
}
