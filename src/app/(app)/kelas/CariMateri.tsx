"use client";
import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LencanaTonton, Sampul } from "@/components/Sampul";
import { Kosong, Kotak, Tombol } from "@/components/dasar";
import { Memuat } from "@/components/ui";
import { LABEL_JENIS, type Kelas } from "@/data/materi-tipe";
import { ChevronRight, Search } from "lucide-react";

const MAKS = 40;

/** Cari di semua materi kelas. Daftar materinya baru diunduh saat kotak cari disentuh. */
export function CariMateri({ total, children }: { total: number; children: ReactNode }) {
  const [q, setQ] = useState("");
  const [kelas, setKelas] = useState<Kelas[] | null>(null);
  const [galat, setGalat] = useState(false);
  const [perlu, setPerlu] = useState(false);
  useEffect(() => {
    if (!perlu || kelas) return;
    setGalat(false);
    import("@/data/materi").then((m) => setKelas(m.KELAS)).catch(() => { setGalat(true); setPerlu(false); });
  }, [perlu, kelas]);

  const kata = q.trim().toLowerCase();
  const hasil = useMemo(() => {
    if (!kelas || !kata) return [];
    const potong = kata.split(/\s+/);
    return kelas
      .flatMap((k) => k.bagian.flatMap((b) => b.isi.map((m) => ({ m, k, teks: `${m.judul} ${b.judul ?? ""} ${k.judul}`.toLowerCase() }))))
      .filter((x) => potong.every((p) => x.teks.includes(p)))
      // Judul materinya sendiri cocok: lebih dulu daripada yang hanya nama kelasnya cocok
      .sort((a, b) => Number(!a.m.judul.toLowerCase().includes(kata)) - Number(!b.m.judul.toLowerCase().includes(kata)));
  }, [kelas, kata]);

  return (
    <>
      <label className="relative mb-5 block">
        <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-teks-3" />
        <input type="search" aria-label="Cari materi" className="input rounded-full pl-10" placeholder={`Cari dari ${total} materi`} value={q} onFocus={() => setPerlu(true)} onChange={(e) => { setPerlu(true); setQ(e.target.value); }} />
      </label>
      {!kata ? children : galat ? (
        <Kotak nada="bahaya">Daftar materi gagal dimuat. Periksa internet, lalu ketik lagi.</Kotak>
      ) : !kelas ? (
        <Memuat />
      ) : hasil.length === 0 ? (
        <Kosong ikon={Search} judul={`Belum ada materi "${q.trim()}"`} teks="Coba kata yang lebih pendek, mis. roti atau iklan." aksi={<Tombol varian="kedua" onClick={() => setQ("")}>Lihat semua kelas</Tombol>} />
      ) : (
        <>
          <p role="status" className="mb-2 text-sm text-teks-2"><b className="text-tinta">{hasil.length}</b> materi cocok{hasil.length > MAKS ? `, ${MAKS} teratas ditampilkan` : ""}</p>
          <ul className="kartu divide-y divide-garis overflow-hidden">
            {hasil.slice(0, MAKS).map(({ m, k }) => (
              <li key={`${k.slug}-${m.id}`}>
                <Link href={`/kelas/${k.slug}/${m.id}`} prefetch={false} className="kartu-tekan flex items-center gap-3 px-3 py-2.5">
                  <span className="relative shrink-0"><Sampul id={m.id} jenis={m.jenis} lebar={160} className="aspect-video w-24 rounded-xl" /><LencanaTonton id={m.id} jenis={m.jenis} /></span>
                  <span className="min-w-0 flex-1"><span className="line-clamp-2 font-semibold leading-snug">{m.judul.replace(/^\d+(\.\d+)?\.?\s+/, "")}</span><span className="block truncate text-caption text-teks-2">{LABEL_JENIS[m.jenis]} · {k.judul}</span></span>
                  <ChevronRight size={18} className="shrink-0 text-teks-3" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
