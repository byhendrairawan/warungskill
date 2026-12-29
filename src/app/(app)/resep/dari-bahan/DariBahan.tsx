"use client";
import { denganKatalog } from "@/components/DenganKatalog";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { FotoResep } from "@/components/ui";
import type { ResepKartu } from "@/data/kategori";
import { BAHAN, BAHAN_MAP } from "@/data/bahan";
import { hitungResep, rupiah } from "@/lib/hitung";
import { BAHAN_DASAR, cariDariBahan } from "@/lib/resep-alat";
import { Check, Plus, X } from "lucide-react";
import { IkonKulkas } from "@/components/ikon";

const LS = "ws_bahan_rumah";

function DariBahan({ resep }: { resep: ResepKartu[] }) {
  const { harga } = useAuth();
  const [punya, setPunya] = useState<Set<string>>(new Set());
  const [cari, setCari] = useState("");
  useEffect(() => {
    try {
      setPunya(new Set(JSON.parse(localStorage.getItem(LS) ?? "[]")));
    } catch {}
  }, []);
  const ubah = (s: Set<string>) => {
    setPunya(s);
    try {
      localStorage.setItem(LS, JSON.stringify([...s]));
    } catch {}
  };
  const toggle = (k: string) => {
    const s = new Set(punya);
    if (s.has(k)) s.delete(k);
    else s.add(k);
    ubah(s);
  };

  // Bahan yang paling sering dipakai di semua resep, untuk dipilih sekali ketuk
  const populer = useMemo(() => {
    const n = new Map<string, number>();
    for (const r of resep) for (const [k] of r.bahan) if (!BAHAN_DASAR.has(k) && BAHAN_MAP[k]) n.set(k, (n.get(k) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, 36).map(([k]) => k);
  }, [resep]);
  const hasil = useMemo(() => cariDariBahan(resep, punya), [resep, punya]);
  const saranCari = cari.trim().length >= 2 ? BAHAN.filter((b) => b.jenis === "bahan" && !punya.has(b.key) && b.nama.toLowerCase().includes(cari.toLowerCase())).slice(0, 8) : [];
  const nama = (k: string) => BAHAN_MAP[k]?.nama ?? k;

  return (
    <main>
      <Header judul="Masak dari bahan di rumah" kembali="/resep" />
      <p className="text-sm text-teks-2">Centang bahan yang ada di dapurmu. Garam, gula, minyak, dan merica dianggap sudah ada.</p>

      <div className="dua-kolom lg:mt-4">
      <div className="kolom-kanan">
      <label className="relative mt-3 block">
        <span className="sr-only">Cari bahan lain</span>
        <input type="search" className="input rounded-full" placeholder="Cari bahan lain, mis. keju" value={cari} onChange={(e) => setCari(e.target.value)} />
      </label>
      {saranCari.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {saranCari.map((b) => (
            <button key={b.key} type="button" onClick={() => { toggle(b.key); setCari(""); }} className="chip text-caption"><Plus size={14} />{b.nama}</button>
          ))}
        </div>
      )}

      {punya.size > 0 && (
        <section aria-label="Bahan yang kamu punya" className="mt-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">Punyaku ({punya.size})</p>
            <button type="button" onClick={() => ubah(new Set())} className="min-h-11 px-1 text-sm font-bold text-brand-700">Kosongkan</button>
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {[...punya].map((k) => (
              <button key={k} type="button" onClick={() => toggle(k)} aria-label={`Hapus ${nama(k)}`} className="chip chip-aktif text-caption">{nama(k)}<X size={14} /></button>
            ))}
          </div>
        </section>
      )}

      <details className="kartu mt-3 p-3" open={punya.size < 3}>
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold">Bahan yang sering dipakai</summary>
        <div className="flex flex-wrap gap-1.5 pb-1">
          {populer.map((k) => {
            const aktif = punya.has(k);
            return (
              <button key={k} type="button" aria-pressed={aktif} onClick={() => toggle(k)} className={`chip text-caption ${aktif ? "chip-aktif" : "bg-kertas shadow-none"}`}>
                {aktif && <Check size={14} />}{nama(k)}
              </button>
            );
          })}
        </div>
      </details>
      </div>

      <section aria-live="polite" aria-label="Resep yang bisa dibuat" className="mt-5 lg:mt-0">
        {punya.size === 0 ? (
          <div className="kartu flex flex-col items-center gap-2 p-6 text-center">
            <IkonKulkas size={32} className="text-brand-700" aria-hidden />
            <p className="text-sm text-teks-2">Pilih minimal satu bahan untuk melihat resep yang bisa langsung dibuat.</p>
          </div>
        ) : hasil.length === 0 ? (
          <p className="kartu p-4 text-sm text-teks-2">Belum ada resep yang setengah bahannya cocok. Tambah beberapa bahan lagi.</p>
        ) : (
          <>
            <h2 className="text-lg font-extrabold">{hasil.length} resep bisa dibuat</h2>
            <ul className="mt-2 grid grid-cols-1 gap-2 xl:grid-cols-2 xl:gap-3">
              {hasil.map(({ r, kurang, skor }) => {
                const h = hitungResep(r, harga);
                return (
                  <li key={r.slug}>
                    <Link href={`/resep/${r.slug}`} className="kartu kartu-tekan flex h-full gap-3 p-2.5">
                      <FotoResep r={r} className="size-20 shrink-0 rounded-2xl" />
                      <span className="min-w-0 flex-1 py-0.5">
                        <span className="line-clamp-2 font-bold leading-snug">{r.nama}</span>
                        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-caption font-bold ${skor === 1 ? "bg-sukses-50 text-sukses" : "bg-peringatan-50 text-tinta"}`}>{skor === 1 ? "Semua bahan ada" : `Kurang ${kurang.length}: ${kurang.slice(0, 3).map(nama).join(", ")}${kurang.length > 3 ? "…" : ""}`}</span>
                        <span className="mt-0.5 block text-caption text-teks-2">Untung {rupiah(h.untungPerPorsi)}/{r.satuan} · {r.durasiMenit} mnt</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
      </div>
    </main>
  );
}

export default denganKatalog(DariBahan, "Masak dari bahan di rumah", "/resep");
