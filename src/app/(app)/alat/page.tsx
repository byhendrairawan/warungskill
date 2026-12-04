import Link from "next/link";
import { Header } from "@/components/Nav";
import { Store, Megaphone, ChefHat, MessagesSquare, Palette, Calculator, Tags, Bike, ChevronRight, ShoppingBasket, CalendarDays, Sticker, ShieldCheck } from "lucide-react";

const ALAT = [
  { href: "/alat/nama-usaha", t: "Cari Nama Usaha", d: "Nama + tagline yang gampang diingat", icon: Store, c: "#8B5CF6", ai: true },
  { href: "/alat/konten", t: "Bikin Caption & Ide Video", d: "Caption IG/WA, hook video pendek, hashtag", icon: Megaphone, c: "#EC4899", ai: true },
  { href: "/alat/desain", t: "Desain Promosi", d: "Postingan, status WA, brosur, label stiker", icon: Palette, c: "#F97316", ai: true },
  { href: "/alat/kalender", t: "Kalender Konten 30 Hari", d: "Rencana posting harian + paket musiman (Lebaran, Natal, dll.)", icon: CalendarDays, c: "#DB2777", ai: true },
  { href: "/alat/tanya-resep", t: "Tanya Resep", d: "Ganti bahan, tekan modal, ubah porsi", icon: ChefHat, c: "#16A34A", ai: true },
  { href: "/alat/mentor", t: "Mentor Bisnis Kuliner", d: "Tanya strategi jualan kapan saja", icon: MessagesSquare, c: "#0EA5E9", ai: true },
  { href: "/hpp", t: "Kalkulator HPP", d: "Modal, harga jual & balik modal", icon: Calculator, c: "#1F7A4D" },
  { href: "/alat/harga-jual", t: "Harga Ojol, Reseller & Paket", d: "Harga GoFood/GrabFood, titip jual, paket hemat", icon: Bike, c: "#1F7A4D" },
  { href: "/alat/belanja", t: "Belanja Gabungan", d: "Satu daftar belanja untuk beberapa menu", icon: ShoppingBasket, c: "#1F7A4D" },
  { href: "/alat/label", t: "Label Kemasan", d: "Komposisi, kedaluwarsa, P-IRT, siap cetak stiker", icon: Sticker, c: "#F97316" },
  { href: "/alat/halal", t: "Asisten Halal Self-Declare", d: "Cek bahan berisiko & syarat sertifikat halal gratis", icon: ShieldCheck, c: "#16A34A" },
  { href: "/harga-bahan", t: "Harga Bahan", d: "Sesuaikan dengan pasar di kotamu", icon: Tags, c: "#F5B400" },
];

export default function Alat() {
  return (
    <main>
      <Header judul="Alat Bantu" />
      {[
        { judul: "Asisten AI", sub: "Tulis, rancang, dan tanya apa saja soal usahamu", isi: ALAT.filter((x) => x.ai) },
        { judul: "Hitung & harga", sub: "Pastikan setiap porsi tetap untung", isi: ALAT.filter((x) => !x.ai) },
      ].map((g) => (
        <section key={g.judul} className="mb-6">
          <h2 className="text-lg font-extrabold">{g.judul}</h2>
          <p className="mb-2 text-xs text-tinta/70">{g.sub}</p>
          <ul className="kartu divide-y divide-garis overflow-hidden">
            {g.isi.map(({ href, t, d, icon: Icon }) => (
              <li key={href}>
                <Link href={href} className="kartu-tekan flex items-center gap-3 px-4 py-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700"><Icon size={22} strokeWidth={2} aria-hidden /></span>
                  <div className="flex-1">
                    <p className="font-bold">{t}</p>
                    <p className="text-xs text-tinta/70">{d}</p>
                  </div>
                  <ChevronRight size={18} className="text-tinta/55" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
