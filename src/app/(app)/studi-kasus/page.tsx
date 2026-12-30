import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Header } from "@/components/Nav";
import type { Kasus } from "@/data/studi-kasus";
import { KISAH_NYATA } from "@/data/studi-kasus";
import { LATIHAN } from "@/data/studi-latihan";

export const metadata: Metadata = { title: "Studi kasus", description: "Kisah nyata usaha kuliner dan latihan hitungan untuk belajar mengambil keputusan." };

const Daftar = ({ isi }: { isi: Kasus[] }) => (
  <ul className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
    {isi.map((k) => (
      <li key={k.slug}>
        <Link href={`/studi-kasus/${k.slug}`} prefetch={false} className="kartu kartu-tekan flex h-full items-center gap-3 p-4">
          <span className="min-w-0 flex-1 self-start">
            <span className="block text-caption font-semibold text-teks-3">{k.topik}</span>
            <span className="mt-0.5 block text-base font-extrabold leading-snug">{k.judul}</span>
            <span className="mt-1 block text-sm text-teks-2">{k.ringkas}</span>
            <span className="mt-2 block text-caption text-teks-3">{k.usaha}</span>
          </span>
          <ChevronRight size={18} aria-hidden className="shrink-0 text-teks-3" />
        </Link>
      </li>
    ))}
  </ul>
);

export default function Halaman() {
  return (
    <main>
      <Header judul="Studi Kasus" kembali="/mentor" />
      <section aria-labelledby="judul-nyata">
        <h2 id="judul-nyata" className="text-lg font-extrabold">Kisah nyata</h2>
        <p className="text-sm text-teks-2">Usaha sungguhan, diringkas dari liputan dan penelitian. Tautan sumbernya ada di tiap kisah.</p>
        <Daftar isi={KISAH_NYATA} />
      </section>
      <section aria-labelledby="judul-latihan" className="mt-8">
        <h2 id="judul-latihan" className="text-lg font-extrabold">Latihan hitungan</h2>
        <p className="text-sm text-teks-2">Contoh, bukan orang sungguhan. Modalnya dihitung dari resep di app.</p>
        <Daftar isi={LATIHAN} />
      </section>
    </main>
  );
}
