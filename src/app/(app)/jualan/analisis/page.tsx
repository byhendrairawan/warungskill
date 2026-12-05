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
import { ChartScatter, Share2, Info } from "lucide-react";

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
        <PerluMasuk pesan="Daftar gratis untuk melihat menu mana yang paling laris dan paling untung" ikon={ChartScatter} manfaat={["Menu andalan vs menu yang membebani", "Saran harga & promosi tiap menu", "Dihitung dari catatan jualanmu sendiri"]} />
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
      <p className="-mt-1 mb-3 text-sm text-tinta/70">Menu mana yang laris, mana yang benar-benar menghasilkan untung, dan apa yang sebaiknya dilakukan.</p>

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
        <div className="rounded-2xl bg-kertas p-5 text-center text-sm text-tinta/70">
          <p>Belum ada jualan tercatat dalam {hari} hari terakhir.</p>
          <Link href="/jualan" className="tombol mt-3">Catat jualan</Link>
        </div>
      ) : (
        <>
          {!a.cukup && (
            <p role="note" className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950 ring-1 ring-amber-200">
              Datanya masih sedikit ({angka(a.totalQty)} porsi, {a.menu.length} menu). Hasil makin akurat setelah minimal 2 menu dan 20 porsi tercatat.
            </p>
          )}
          {a.modalKosong && (
            <p role="note" className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-900 ring-1 ring-red-200">
              Modal semua menu masih 0, jadi untungnya belum bisa dibandingkan. Isi modal tiap menu di <Link href="/jualan/menu" className="font-semibold underline">Menu</Link> (bisa dari Kalkulator HPP).
            </p>
          )}

          <section aria-label="Peta menu" className="relative">
            <div className="grid grid-cols-[1.25rem_1fr_1fr] grid-rows-[1fr_1fr_1.25rem] gap-1.5">
              <span className="row-span-2 flex items-center justify-center text-[11px] font-semibold text-tinta/60 [writing-mode:vertical-rl] rotate-180">Untung per porsi →</span>
              {KOTAK.map((k) => {
                const isi = a.menu.filter((m) => m.kelompok === k);
                const K = KELOMPOK[k];
                return (
                  <div key={k} className="min-h-28 rounded-2xl bg-white p-2.5 shadow-lembut" style={{ borderTop: `4px solid ${K.warna}` }}>
                    <p className="text-sm font-extrabold" style={{ color: K.warna }}>{K.nama}</p>
                    <p className="text-[11px] leading-tight text-tinta/65">{K.ringkas}</p>
                    <ul className="mt-1.5 space-y-0.5 text-xs font-semibold">
                      {isi.slice(0, 4).map((m) => <li key={m.kunci} className="truncate">{m.nama}</li>)}
                      {isi.length > 4 && <li className="text-tinta/60">+{isi.length - 4} lainnya</li>}
                      {isi.length === 0 && <li className="font-normal text-tinta/45">—</li>}
                    </ul>
                  </div>
                );
              })}
              <span />
              <span className="col-span-2 text-center text-[11px] font-semibold text-tinta/60">Laris (porsi terjual) →</span>
            </div>
          </section>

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
                      <span className="block truncate font-bold">{m.nama}</span>
                      <span className="block text-xs text-tinta/70">{angka(m.qty)} porsi ({angka(m.porsiPersen)}%) · untung {rupiah(m.untungPerPorsi)}/porsi</span>
                    </span>
                    <span className="text-right">
                      <span className={`block font-extrabold tabular-nums ${m.untung >= 0 ? "text-untung" : "text-cabai-600"}`}>{rupiah(m.untung)}</span>
                      <span className="block text-[11px] font-semibold" style={{ color: K.warna }}>{K.nama}</span>
                    </span>
                  </button>
                  {terbuka && (
                    <div className="border-t border-garis px-4 py-3 text-sm">
                      <p className="text-xs text-tinta/70">Harga rata-rata {rupiah(m.hargaRata)} · modal {rupiah(m.modalRata)} · margin {angka(m.margin)}%</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5">
                        {m.saran.map((s) => <li key={s}>{s}</li>)}
                      </ul>
                      <Link href={`/alat/harga-jual?nama=${encodeURIComponent(m.nama)}&hpp=${Math.round(m.modalRata)}&jual=${Math.round(m.hargaRata)}`} className="mt-2 flex min-h-10 items-center text-sm font-semibold text-brand-700">
                        Hitung harga ojol, reseller & paket →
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
          <p className="mt-4 flex gap-2 rounded-xl bg-kertas px-3 py-2 text-xs text-tinta/70">
            <Info size={16} className="shrink-0" aria-hidden />
            Laris = terjual minimal 70% dari rata-rata porsi per menu. Untung besar = untung per porsi di atas rata-rata ({rupiah(a.rataUntungPorsi)}). Untung dihitung dari harga & modal yang tercatat saat jualan.
          </p>
        </>
      )}
    </main>
  );
}
