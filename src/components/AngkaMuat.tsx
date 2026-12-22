import { Fragment } from "react";

/**
 * Angka yang mengecil sendiri mengikuti lebar kotaknya, supaya "Rp12.500.000" tidak keluar kartu di HP kecil.
 * Tidak pernah dipotong "…": nominal yang terpotong bisa salah dibaca. Batas bawah 12 px, setelah itu pindah baris.
 */
export function AngkaMuat({ teks, maks = 1.125 }: { teks: string; maks?: number }) {
  return (
    <span className="block [container-type:inline-size]">
      <span className="block [overflow-wrap:normal]" style={{ fontSize: `clamp(12px, ${(100 / (Math.max(teks.length, 1) * 0.6)).toFixed(1)}cqi, ${maks}rem)` }}>
        {/* Bila tetap tidak muat, patah hanya setelah titik ribuan, bukan di tengah angka */}
        {(teks.match(/[^.]*\.|[^.]+$/g) ?? [teks]).map((b, i) => <Fragment key={i}>{i > 0 && <wbr />}{b}</Fragment>)}
      </span>
    </span>
  );
}
