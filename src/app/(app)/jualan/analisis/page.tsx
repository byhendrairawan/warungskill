"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan } from "@/components/TabJualan";
import { GagalMuat, Memuat, PerluMasuk } from "@/components/ui";
import { ambilSemua } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { angka, rupiah } from "@/lib/hitung";
import type { Penjualan } from "@/lib/menu";
import { analisisMenu, rentangHari, KELOMPOK, type Kelompok } from "@/lib/analisis-menu";
import { Share2, Info, ChevronRight } from "lucide-react";
import { IkonAndalan } from "@/components/ikon";

const PERIODE = [
  { n: 7, t: "7 hari" },
  { n: 30, t: "30 hari" },
  { n: 90, t: "3 bulan" },
];

// Kotak 2×2: atas = untung besar, kanan = laris
const KOTAK: Kelompok[] = ["potensial", "andalan", "beban", "laris-tipis"];

export default function AnalisisMenu() {
  const { user, siap, profil } = useAuth();
  const [hari, setHari] = useState(30);
  const [jual, setJual] = useState<Penjualan[] | null>(null);
  const [buka, setBuka] = useState<string | null>(null);
  const [galat, setGalat] = useState("");
  const [ulang, setUlang] = useState(0);

  useEffect(() => {
    if (!user) return;
    setJual(null);
    const { awal, akhir } = rentangHari(hari);
    setGalat("");
    let batal = false;
    ambilSemua<Penjualan>((sb) => sb.from("penjualan").select("*").gte("tanggal", awal).lte("tanggal", akhir).order("tanggal").order("id"))
      .then((d) => { if (!batal) setJual(d); })
      .catch((e) => { if (!batal) setGalat(pesanGalat(e, "Gagal memuat catatan jualan")); });
    return () => { batal = true; };
  }, [user, hari, ulang]);

  if (siap && !user)
    return (
      <main>
        <Header judul="Analisis Menu" kembali="/jualan/laporan" />
        <PerluMasuk pesan="Masuk untuk melihat menu mana yang paling laris dan paling untung" ikon={IkonAndalan} manfaat={["Menu andalan vs menu yang membebani", "Saran harga & promosi tiap menu", "Dihitung dari catatan jualanmu sendiri"]} />
      </main>
    );

  const a = jual ? analisisMenu(jual) : null;

  const teks = a && [
    `*Analisis menu ${profil?.nama_usaha || ""} (${hari} hari terakhir)*`,
    ...KOTAK.map((k) => {
      const isi = a.menu.filter((m) => m.kelompok === k).map((m) => m.nama);
      return isi.length ? `${KELOMPOK[k].nama}: ${isi.join(", ")}` : "";
    }),
    "Dihitung dengan WarungSkill",
  ].filter(Boolean).join("\n");

  return (
    <main>
      <Header judul="Analisis Menu" kembali="/jualan/laporan" />
      <TabJualan />
      <p className="-mt-1 mb-3 text-sm text-teks-2">Menu mana yang laris, mana yang benar-benar menghasilkan untung, dan apa yang sebaiknya dilakukan.</p>

      <div className="mb-3 flex gap-2" role="tablist" aria-label="Periode">
        {PERIODE.map((p) => (
          <button key={p.n} role="tab" aria-selected={hari === p.n} className={`chip ${hari === p.n ? "chip-aktif" : ""}`} onClick={() => setHari(p.n)}>{p.t}</button>
        ))}
      </div>

      {galat ? (
        <GagalMuat pesan={galat} onUlang={() => setUlang((x) => x + 1)} />
      ) : !a ? (
        <Memuat />
      ) : a.menu.length === 0 ? (
        <div className="rounded-2xl bg-kertas p-5 text-center text-sm text-teks-2">
          <p>Belum ada jualan tercatat dalam {hari} hari terakhir.</p>
          <Link href="/jualan" className="tombol mt-3">Catat jualan</Link>
        </div>
      ) : (
        <>
          {!a.cukup && (
            <p role="note" className="mb-3 rounded-xl bg-peringatan-50 px-3 py-2 text-sm text-peringatan ring-1 ring-peringatan/20">
              Datanya masih sedikit ({angka(a.totalQty)} porsi, {a.menu.length} menu). Hasil makin akurat setelah minimal 2 menu dan 20 porsi tercatat.
            </p>
          )}
          {a.modalKosong && (
            <p role="note" className="mb-3 rounded-xl bg-bahaya-50 px-3 py-2 text-sm text-bahaya ring-1 ring-bahaya/20">
              Modal semua menu masih 0, jadi untungnya belum bisa dibandingkan. Isi modal tiap menu di <Link href="/jualan/menu" className="font-semibold underline">Menu</Link> (bisa dari Kalkulator HPP).
            </p>
          )}

          <div className="rata-atas lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
          <section aria-label="Peta menu" className="relative lg:sticky lg:top-20">
            <div className="grid grid-cols-[1.25rem_minmax(0,1fr)_minmax(0,1fr)] grid-rows-[1fr_1fr_1.25rem] gap-1.5">
              <span className="row-span-2 flex items-center justify-center text-caption font-semibold text-teks-3 [writing-mode:vertical-rl] rotate-180">Untung per porsi →</span>
              {KOTAK.map((k) => {
                const isi = a.menu.filter((m) => m.kelompok === k);
                const K = KELOMPOK[k];
                return (
                  <div key={k} className="min-h-28 rounded-2xl bg-white p-2.5 shadow-lembut">
                    <p className="text-sm font-extrabold" style={{ color: K.warna }}>{K.nama}</p>
                    <p className="text-caption leading-tight text-teks-3">{K.ringkas}</p>
                    <ul className="mt-1.5 space-y-0.5 text-xs font-semibold">
                      {isi.slice(0, 4).map((m) => <li key={m.kunci} className="line-clamp-2">{m.nama}</li>)}
                      {isi.length > 4 && <li className="text-teks-3">+{isi.length - 4} lainnya</li>}
                      {isi.length === 0 && <li className="font-normal text-teks-3">Belum ada</li>}
                    </ul>
                  </div>
                );
              })}
              <span />
              <span className="col-span-2 text-center text-caption font-semibold text-teks-3">Laris (porsi terjual) →</span>
            </div>
          </section>

          <div>
          <h2 className="mt-6 text-lg font-extrabold">Saran per menu</h2>
          <ul className="mt-2 space-y-2">
            {a.menu.map((m) => {
              const K = KELOMPOK[m.kelompok];
              const terbuka = buka === m.kunci;
              return (
                <li key={m.kunci} className="kartu overflow-hidden">
                  <button className="flex w-full items-center gap-3 px-4 py-3 text-left" onClick={() => setBuka(terbuka ? null : m.kunci)} aria-expanded={terbuka}>
                    <span className="size-3 shrink-0 rounded-full" style={{ background: K.warna }} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 font-bold leading-snug">{m.nama}</span>
                      <span className="block text-xs text-teks-2">{angka(m.qty)} porsi ({angka(m.porsiPersen)}%) · {m.untungPerPorsi < 0 ? "rugi" : "untung"} {rupiah(Math.abs(m.untungPerPorsi))}/porsi</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className={`block font-extrabold tabular-nums ${m.untung >= 0 ? "text-untung" : "text-bahaya"}`}>{rupiah(m.untung)}</span>
                      <span className="block text-caption font-semibold" style={{ color: K.warna }}>{K.nama}</span>
                    </span>
                  </button>
                  {terbuka && (
                    <div className="border-t border-garis px-4 py-3 text-sm">
                      <p className="text-xs text-teks-2">Harga rata-rata {rupiah(m.hargaRata)} · modal {rupiah(m.modalRata)} · margin {angka(m.margin)}%</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5">
                        {m.saran.map((s) => <li key={s}>{s}</li>)}
                      </ul>
                      <Link href={`/alat/harga-jual?nama=${encodeURIComponent(m.nama)}&hpp=${Math.round(m.modalRata)}&jual=${Math.round(m.hargaRata)}`} className="mt-2 flex min-h-11 items-center text-sm font-semibold text-brand-700">
                        Hitung harga ojol, reseller & paket<ChevronRight size={16} aria-hidden />
                      </Link>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {teks && (
            <a className="tombol-2 mt-5 w-full" href={`https://wa.me/?text=${encodeURIComponent(teks)}`} target="_blank" rel="noreferrer"><Share2 size={18} />Bagikan ringkasan</a>
          )}
          <p className="mt-4 flex gap-2 rounded-xl bg-kertas px-3 py-2 text-xs text-teks-2">
            <Info size={16} className="shrink-0" aria-hidden />
            Laris = terjual minimal 70% dari rata-rata porsi per menu. Untung besar = untung per porsi di atas rata-rata ({rupiah(a.rataUntungPorsi)}). Untung dihitung dari harga & modal yang tercatat saat jualan.
          </p>
          </div>
          </div>
        </>
      )}
    </main>
  );
}
