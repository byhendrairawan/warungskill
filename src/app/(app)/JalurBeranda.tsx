"use client";
import { Check, ChevronRight } from "lucide-react";
import Link from "next/link";
import { AngkaMuat } from "@/components/AngkaMuat";
import { Tombol } from "@/components/dasar";
import type { HasilEvaluasi } from "@/lib/evaluasi";
import { angka, rupiah } from "@/lib/hitung";
import { useJalur } from "@/lib/pakai-jalur";
import { rencanaTerisi } from "@/lib/rencana";

const tgl = (t: string) => new Date(`${t}T00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
const TITIK = { sukses: "text-sukses", peringatan: "", bahaya: "text-bahaya" } as const;

/** Tujuh hari terakhir dinilai tanpa AI, jadi tetap ada saat kuota AI habis */
function Evaluasi({ e }: { e: HasilEvaluasi }) {
  const { ini, lalu, temuan } = e;
  return (
    <section aria-labelledby="judul-evaluasi" className="kartu px-4 pt-4 pb-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="judul-evaluasi" className="text-lg font-extrabold">Evaluasi mingguan</h2>
        <p className="text-caption text-teks-2">{tgl(e.awal)} sampai {tgl(e.akhir)}</p>
      </div>
      {ini.hari > 0 && (
        <dl className="mt-2 grid grid-cols-2 gap-3">
          <div><dt className="text-caption text-teks-2">Untung dari menu</dt><dd className={`text-lg font-extrabold ${ini.untung < 0 ? "text-bahaya" : "text-sukses"}`}><AngkaMuat teks={rupiah(ini.untung)} /></dd>{lalu.hari > 0 && <dd className="text-caption text-teks-3">minggu lalu {rupiah(lalu.untung)}</dd>}</div>
          <div><dt className="text-caption text-teks-2">Laku per hari jualan</dt><dd className="text-lg font-extrabold">{angka(Math.round(ini.porsiHari))} porsi</dd>{lalu.hari > 0 && <dd className="text-caption text-teks-3">minggu lalu {angka(Math.round(lalu.porsiHari))}</dd>}</div>
        </dl>
      )}
      <ul className="mt-2 divide-y divide-garis border-t border-garis">
        {temuan.slice(0, 2).map((t) => (
          <li key={t.k}>
            <Link href={t.href} className="flex items-center gap-2 py-3">
              <span className="min-w-0 flex-1">
                <span className={`block font-bold [overflow-wrap:anywhere] ${TITIK[t.nada]}`}>{t.judul}</span>
                <span className="block text-sm text-teks-2">{t.isi}</span>
                <span className="mt-1 block text-sm font-bold text-brand-700">{t.aksi}</span>
              </span>
              <ChevronRight size={18} aria-hidden className="shrink-0 text-teks-3" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Posisi siswa di Jalur Mentor dan tugas berikutnya, ditambah evaluasi bila sudah berjualan */
export function JalurBeranda() {
  const { jalur, toggle, evaluasi, rencana, siap } = useJalur();
  if (!siap) return <div role="status" aria-label="Memuat Jalur Mentor" className="kilau h-72 rounded-2xl" />;
  const { aktif, tahap, berikut } = jalur;
  const adaRencana = !!rencana && rencanaTerisi(rencana);
  return (
    <div className="space-y-4">
      {evaluasi && <Evaluasi e={evaluasi} />}
      <section aria-labelledby="judul-jalur" className="kartu p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="judul-jalur" className="text-lg font-extrabold">Jalur Mentor</h2>
          <p className="shrink-0 text-sm font-semibold text-teks-2">{aktif ? `Tahap ${aktif.i + 1} dari ${tahap.length}` : "Selesai"}</p>
        </div>
        <div role="img" aria-label={tahap.map((t) => `${t.tahap.judul}: ${t.beres ? "selesai" : t.lewat ? "dilewati" : `${t.selesai} dari ${t.jumlah}`}`).join(", ")} className="mt-2 flex gap-1">
          {tahap.map((t) => (
            <span key={t.tahap.k} className="h-1.5 flex-1 overflow-hidden rounded-full bg-garis">
              <span className="block h-full rounded-full bg-brand-600" style={{ width: `${t.beres ? 100 : (t.selesai / t.jumlah) * 100}%` }} />
            </span>
          ))}
        </div>
        {aktif ? (
          <>
            <p className="mt-3 font-extrabold">{aktif.tahap.judul}</p>
            <p className="text-sm text-teks-2">{aktif.tahap.tujuan}</p>
            <ol className="mt-2 divide-y divide-garis">
              {berikut.slice(0, evaluasi ? 2 : 3).map((t) => (
                <li key={t.k} className="flex items-center">
                  <button type="button" onClick={() => toggle(t.k)} aria-label={`Tandai selesai: ${t.t}`} className="-ml-2.5 grid size-11 shrink-0 place-items-center rounded-full active:bg-kertas">
                    <span className="size-6 rounded-full ring-[1.5px] ring-tinta/30" />
                  </button>
                  <Link href={`/mentor#${t.k}`} className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-2 text-base font-medium">
                    <span className="min-w-0">{t.t}</span><ChevronRight size={16} aria-hidden className="shrink-0 text-teks-3" />
                  </Link>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-sukses"><Check size={18} aria-hidden />Semua tahap selesai. Lanjutkan evaluasi tiap minggu.</p>
        )}
        <div className="mt-3 grid grid-cols-1 gap-2 min-[340px]:grid-cols-2">
          <Tombol ukuran="sm" varian="kedua" href="/mentor">Semua tahap</Tombol>
          <Tombol ukuran="sm" varian="kedua" href="/rencana">{adaRencana ? "Rencana Usaha" : "Buat rencana"}</Tombol>
        </div>
      </section>
    </div>
  );
}
