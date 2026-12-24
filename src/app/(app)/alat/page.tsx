import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { AksiJudul } from "@/components/dasar";
import { Header } from "@/components/Nav";
import { KELOMPOK_ALAT } from "@/data/alat";

export default function HalamanAlat() {
  return (
    <main>
      <Header judul="Alat" kanan={<AksiJudul href="/cari"><Search size={18} aria-hidden />Cari</AksiJudul>} />
      <div className="md:columns-2 md:gap-6">
        {KELOMPOK_ALAT.map(({ judul, isi }) => (
          <section key={judul} aria-label={judul} className="mb-6 break-inside-avoid">
            <h2 className="mb-2 text-lg font-extrabold">{judul}</h2>
            <ul className="kartu divide-y divide-garis overflow-hidden">
              {isi.map(({ href, t, d, icon: Icon, ai }) => (
                <li key={href}>
                  <Link href={href} className="kartu-tekan flex min-h-[68px] items-center gap-3.5 px-4 py-2.5">
                    <Icon size={28} strokeWidth={1.9} className="shrink-0 text-brand-700" aria-hidden />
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
