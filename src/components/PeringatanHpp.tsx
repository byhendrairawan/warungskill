"use client";
import { rupiah, angka } from "@/lib/hitung";
import type { CekHpp } from "@/lib/peringatan-hpp";
import { TrendingUp, TrendingDown } from "lucide-react";

/** Kotak peringatan saat harga bahan di hitungan HPP sudah berbeda dari harga terbaru. */
export function PeringatanHpp({ c, satuan, pakai, pakaiDanHarga }: { c: CekHpp; satuan: string; pakai: () => void; pakaiDanHarga?: () => void }) {
  if (!c.berubah.length) return null;
  const naik = c.selisih > 0;
  const Ikon = naik ? TrendingUp : TrendingDown;
  return (
    <section role="alert" className={`mb-4 rounded-2xl p-4 ring-1 ${naik ? "bg-peringatan-50 text-peringatan ring-peringatan/20" : "bg-sukses-50 text-sukses ring-sukses/20"}`}>
      <p className="flex items-center gap-2 font-extrabold">
        <Ikon size={20} aria-hidden />
        Harga {c.berubah.length} bahan {naik ? "naik" : "turun"}: modal {naik ? "+" : "−"}{rupiah(Math.abs(c.selisih))}/{satuan} ({naik ? "+" : ""}{angka(c.persen, 1)}%)
      </p>
      <ul className="mt-2 space-y-0.5 text-sm">
        {c.berubah.slice(0, 5).map((b) => (
          <li key={b.id} className="flex justify-between gap-2">
            <span className="truncate">{b.nama}</span>
            <span className="shrink-0 tabular-nums">{rupiah(b.hargaLama)} → <b>{rupiah(b.hargaBaru)}</b></span>
          </li>
        ))}
        {c.berubah.length > 5 && <li className="text-xs opacity-75">+{c.berubah.length - 5} bahan lain</li>}
      </ul>
      {naik && c.jualTetapUntung > 0 && (
        <p className="mt-2 text-sm">
          Dengan harga jual sekarang, untungmu turun dari {rupiah(c.untungLama)} jadi <b>{rupiah(c.untungBaru)}</b> per {satuan}. Supaya untung tetap {rupiah(c.untungLama)}, jual <b>{rupiah(c.jualTetapUntung)}</b>.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="tombol-2 min-h-11 py-2 text-sm" onClick={pakai}>Pakai harga terbaru</button>
        {naik && pakaiDanHarga && c.jualTetapUntung > 0 && (
          <button className="tombol min-h-11 py-2 text-sm" onClick={pakaiDanHarga}>Pakai & jual {rupiah(c.jualTetapUntung)}</button>
        )}
      </div>
    </section>
  );
}
