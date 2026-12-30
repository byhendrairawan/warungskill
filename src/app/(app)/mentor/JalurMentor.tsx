"use client";
import { BookOpen, Check, ChevronDown, MessagesSquare, PlayCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Kotak, Lencana, Tombol } from "@/components/dasar";
import { IkonRencana } from "@/components/ikon";
import { Header } from "@/components/Nav";
import { Memuat } from "@/components/ui";
import { TAHAP, type TugasMentor } from "@/data/jalur-mentor";
import { dariData, tugasSelesai, type StatusTahap } from "@/lib/jalur";
import { useJalur } from "@/lib/pakai-jalur";

export default function JalurMentor({ kasus }: { kasus: Record<string, string> }) {
  const { sinyal, centang, toggle, jalur, siap } = useJalur();
  const [pilih, setPilih] = useState<string | null>(null);
  const [buka, setBuka] = useState<string | null>(null);

  // Tautan langsung ke satu tahap (/mentor#coba) atau tugas (/mentor#m-harga)
  useEffect(() => {
    const baca = () => {
      const k = decodeURIComponent(location.hash.slice(1));
      const t = TAHAP.find((x) => x.k === k || x.tugas.some((y) => y.k === k));
      if (!t) return;
      setPilih(t.k);
      if (t.k !== k) setBuka(k);
    };
    baca();
    window.addEventListener("hashchange", baca);
    return () => window.removeEventListener("hashchange", baca);
  }, []);

  // HP: baris tahap digeser supaya tahap yang dibuka selalu terlihat
  const baris = useRef<HTMLOListElement>(null);
  const kini = pilih ?? jalur.aktif?.tahap.k;
  useEffect(() => {
    const b = baris.current;
    const c = b?.querySelector<HTMLElement>('[aria-current="step"]');
    if (b && c) b.scrollLeft += c.getBoundingClientRect().left - b.getBoundingClientRect().left - (b.clientWidth - c.offsetWidth) / 2;
  }, [kini, siap]);

  if (!siap) return <main><Header judul="Jalur Mentor" kembali="/" /><Memuat /></main>;
  const s = jalur.tahap.find((t) => t.tahap.k === pilih) ?? jalur.aktif ?? jalur.tahap[jalur.tahap.length - 1];
  const loncat = !!jalur.aktif && s.i > jalur.aktif.i && !s.beres;
  const terbuka = buka ?? s.tahap.tugas.find((t) => !tugasSelesai(t, sinyal, centang))?.k;

  return (
    <main>
      <Header judul="Jalur Mentor" kembali="/" />
      <div className="lg:grid lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start lg:gap-6">
        <nav aria-label="Tahap usaha" className="lg:sticky lg:top-20">
          <ol ref={baris} className="gulir-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
            {jalur.tahap.map((t) => (
              <li key={t.tahap.k} className="shrink-0">
                <button type="button" aria-current={t === s ? "step" : undefined} onClick={() => { setPilih(t.tahap.k); setBuka(null); }} className={`chip ${t === s ? "chip-aktif" : "text-teks-2"}`}>
                  {t.beres ? <Check size={16} strokeWidth={3} aria-label="Selesai" /> : `${t.i + 1}.`} {t.tahap.judul}
                </button>
              </li>
            ))}
          </ol>
          <ol className="kartu hidden overflow-hidden lg:block">
            {jalur.tahap.map((t) => (
              <li key={t.tahap.k} className="border-t border-garis first:border-t-0">
                <button type="button" aria-current={t === s ? "step" : undefined} onClick={() => { setPilih(t.tahap.k); setBuka(null); }} className={`flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left ${t === s ? "bg-brand-50" : "hover:bg-kertas"}`}>
                  <Nomor t={t} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{t.tahap.judul}</span>
                    <span className="block text-caption text-teks-2">{t.lewat ? "Dilewati, kamu sudah jualan" : `${t.selesai} dari ${t.jumlah} tugas`}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <Tombol href="/rencana" varian="kedua" penuh ikon={IkonRencana} className="mt-3 max-lg:hidden">Rencana Usaha</Tombol>
        </nav>

        <section aria-labelledby="judul-tahap" className="mt-4 min-w-0 lg:mt-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 id="judul-tahap" className="text-xl font-extrabold">{s.i + 1}. {s.tahap.judul}</h2>
            <p className="text-sm font-semibold text-teks-2">{s.selesai} dari {s.jumlah} selesai</p>
          </div>
          <p className="mt-1 text-teks-2">{s.tahap.tujuan}</p>
          <div className="mt-3 space-y-3">
            {jalur.penjualLama && s.lewat && <Kotak nada="info">Kamu sudah punya catatan jualan, jadi tahap ini boleh dilewati. Buka lagi kalau ada yang ingin dirapikan.</Kotak>}
            {loncat && <Kotak nada="peringatan" judul={`Tahap ${jalur.aktif!.i + 1} belum selesai`}>Kamu boleh membaca atau mengerjakan tahap ini, tapi yang terlewat bisa jadi masalah: {jalur.berikut[0]?.t.toLowerCase()}.</Kotak>}
            {s.beres && <Kotak nada="sukses">{s.tahap.lanjut}{s.i < TAHAP.length - 1 ? ` Lanjut ke tahap ${s.i + 2}.` : ""}</Kotak>}
          </div>
          <ol className="mt-3 space-y-3">
            {s.tahap.tugas.map((t) => (
              <Tugas key={t.k} t={t} kasus={kasus} terbuka={terbuka === t.k} selesai={tugasSelesai(t, sinyal, centang)} otomatis={dariData(t, sinyal, centang)}
                onBuka={() => setBuka(terbuka === t.k ? "-" : t.k)} onCentang={() => toggle(t.k)} />
            ))}
          </ol>
          {!s.beres && <p className="mt-3 text-sm text-teks-2"><b className="text-tinta">Siap lanjut bila:</b> {s.tahap.lanjut}</p>}
          {s.i < TAHAP.length - 1 && (
            <Tombol varian={s.beres ? "utama" : "kedua"} penuh className="mt-4 lg:w-auto" onClick={() => { setPilih(TAHAP[s.i + 1].k); setBuka(null); window.scrollTo({ top: 0 }); }}>Tahap {s.i + 2}: {TAHAP[s.i + 1].judul}</Tombol>
          )}
        </section>
      </div>
    </main>
  );
}

function Nomor({ t }: { t: StatusTahap }) {
  return (
    <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${t.beres ? "bg-brand-600 text-white" : "ring-[1.5px] ring-tinta/30 text-teks-2"}`}>
      {t.beres ? <Check size={16} strokeWidth={3} aria-label="Selesai" /> : t.i + 1}
    </span>
  );
}

function Tugas({ t, kasus, terbuka, selesai, otomatis, onBuka, onCentang }: { t: TugasMentor; kasus: Record<string, string>; terbuka: boolean; selesai: boolean; otomatis: boolean; onBuka: () => void; onCentang: () => void }) {
  const tautan = "flex min-h-11 items-center gap-2 text-sm font-bold text-brand-700";
  return (
    <li id={t.k} className="kartu scroll-mt-20">
      <div className="flex items-center pl-2">
        {otomatis ? (
          <span className="grid size-11 shrink-0 place-items-center"><span className="grid size-6 place-items-center rounded-full bg-brand-600 text-white"><Check size={14} strokeWidth={3} aria-label="Selesai, dari datamu" /></span></span>
        ) : (
          <button type="button" onClick={onCentang} aria-pressed={selesai} aria-label={`${selesai ? "Batalkan tanda selesai" : "Tandai selesai"}: ${t.t}`} className="grid size-11 shrink-0 place-items-center rounded-full active:bg-kertas">
            <span className={`grid size-6 place-items-center rounded-full ${selesai ? "bg-brand-600 text-white" : "ring-[1.5px] ring-tinta/30"}`}>{selesai && <Check size={14} strokeWidth={3} />}</span>
          </button>
        )}
        <button type="button" onClick={onBuka} aria-expanded={terbuka} aria-controls={`isi-${t.k}`} className="flex min-h-14 min-w-0 flex-1 items-center gap-2 py-2 pr-4 pl-1 text-left">
          <span className="min-w-0 flex-1">
            <span className={`block font-bold leading-snug ${selesai ? "text-teks-2" : ""}`}>{t.t}</span>
            {(otomatis || t.opsional) && <span className="mt-1 flex flex-wrap gap-1">{t.opsional && <Lencana>Tidak wajib</Lencana>}{otomatis && <Lencana nada="info">Tercatat dari datamu</Lencana>}</span>}
          </span>
          <ChevronDown size={18} aria-hidden className={`shrink-0 text-teks-3 transition ${terbuka ? "rotate-180" : ""}`} />
        </button>
      </div>
      {terbuka && (
        <div id={`isi-${t.k}`} className="border-t border-garis px-4 pt-3 pb-4">
          <p className="max-w-prose text-base">{t.kenapa}</p>
          <h3 className="mt-3 text-sm font-bold">Caranya</h3>
          <ol className="mt-1 max-w-prose list-decimal space-y-1.5 pl-5 text-base">{t.cara.map((c) => <li key={c}>{c}</li>)}</ol>
          <p className="mt-3 max-w-prose rounded-2xl bg-peringatan-50 px-3.5 py-2.5 text-sm text-peringatan"><b>Sering salah:</b> {t.salah}</p>
          {t.aksi && <Tombol href={t.aksi.href} ukuran="sm" varian={selesai ? "kedua" : "utama"} className="mt-3 max-sm:w-full">{t.aksi.t}</Tombol>}
          <div className="mt-2 flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-5">
            {t.video && <Link href={`/kelas/${t.video.kelas}/${t.video.id}`} prefetch={false} className={tautan}><PlayCircle size={18} aria-hidden className="shrink-0" />Video: {t.video.t}</Link>}
            {t.kasus && kasus[t.kasus] && <Link href={`/studi-kasus/${t.kasus}`} prefetch={false} className={tautan}><BookOpen size={18} aria-hidden className="shrink-0" />Studi kasus: {kasus[t.kasus]}</Link>}
            <Link href={`/alat/mentor?tugas=${t.k}`} prefetch={false} className={tautan}><MessagesSquare size={18} aria-hidden className="shrink-0" />Tanya mentor</Link>
          </div>
        </div>
      )}
    </li>
  );
}
