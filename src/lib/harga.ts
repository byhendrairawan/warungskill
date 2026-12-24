// Rumus harga jual turunan: aplikasi pesan-antar, reseller/titip jual, dan paket hemat.
import { bulatKeAtas } from "@/lib/hitung";

/** Bulatkan ke atas ke kelipatan (default Rp500) supaya tidak rugi receh */
export const bulatAtas = (n: number, k = 500) => bulatKeAtas(n, k);
/** Bulatkan ke bawah ke kelipatan (default Rp500), dipakai untuk harga paket */
export const bulatBawah = (n: number, k = 500) => Math.floor(Math.max(0, n) / k + 1e-7) * k;

const persen = (p: number) => Math.min(Math.max(p, 0), 90) / 100;

/**
 * Harga di aplikasi pesan-antar (GoFood, GrabFood, ShopeeFood) agar untung per porsi
 * sama dengan jualan langsung. Komisi dipotong dari harga menu di aplikasi.
 */
export function hargaOjol({ hpp, untung, komisi, biayaTambah = 0 }: { hpp: number; untung: number; komisi: number; biayaTambah?: number }) {
  const k = persen(komisi);
  const harga = bulatAtas((hpp + untung + biayaTambah) / (1 - k));
  const potongan = harga * k;
  const untungBersih = harga - potongan - hpp - biayaTambah;
  return { harga, potongan, untungBersih };
}

/** Untung per porsi kalau harga jual biasa dipakai apa adanya di aplikasi */
export function untungDiOjol({ hpp, harga, komisi, biayaTambah = 0 }: { hpp: number; harga: number; komisi: number; biayaTambah?: number }) {
  return harga * (1 - persen(komisi)) - hpp - biayaTambah;
}

/** Harga untuk reseller / titip jual: diberi potongan dari harga ecer */
export function hargaReseller({ hpp, hargaEcer, diskon }: { hpp: number; hargaEcer: number; diskon: number }) {
  const harga = bulatBawah(hargaEcer * (1 - persen(diskon)), 100);
  const untungKamu = harga - hpp;
  const untungReseller = hargaEcer - harga;
  /** Diskon terbesar yang masih menyisakan untung minimal 10% dari HPP */
  const diskonMaks = hargaEcer > 0 ? Math.max(0, Math.floor(((hargaEcer - hpp * 1.1) / hargaEcer) * 100 + 1e-9)) : 0;
  return { harga, untungKamu, untungReseller, diskonMaks };
}

/** Paket hemat: beberapa porsi dijual dengan diskon */
export function hargaPaket({ hpp, hargaSatuan, isi, diskon, biayaKemasan = 0 }: { hpp: number; hargaSatuan: number; isi: number; diskon: number; biayaKemasan?: number }) {
  const normal = hargaSatuan * isi;
  const harga = bulatBawah(normal * (1 - persen(diskon)));
  const modal = hpp * isi + biayaKemasan;
  const untung = harga - modal;
  const hemat = normal - harga;
  return { normal, harga, modal, untung, hemat };
}
