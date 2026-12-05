"use client";
// Catatan materi kelas yang sudah dibuka di HP ini (tanpa akun, tanpa server).
// Dipakai untuk tanda centang "sudah ditonton" dan kartu "Lanjutkan belajar".
import { useSyncExternalStore } from "react";

export type Terakhir = { kelas: string; judulKelas: string; id: string; judul: string; jenis: string };
type Isi = { ditonton: string[]; terakhir: Terakhir | null };

const KUNCI = "ws-tontonan";
const KOSONG: Isi = { ditonton: [], terakhir: null };
let simpanan: Isi | null = null;
const pendengar = new Set<() => void>();

function baca(): Isi {
  if (simpanan) return simpanan;
  try {
    const x = JSON.parse(localStorage.getItem(KUNCI) ?? "null");
    simpanan = x && Array.isArray(x.ditonton) ? x : KOSONG;
  } catch {
    simpanan = KOSONG;
  }
  return simpanan!;
}

function tulis(isi: Isi) {
  simpanan = isi;
  try { localStorage.setItem(KUNCI, JSON.stringify(isi)); } catch { /* penyimpanan penuh/diblokir: abaikan */ }
  pendengar.forEach((f) => f());
}

/** Tandai materi sudah dibuka dan jadikan "terakhir dibuka" */
export function catatTonton(t: Terakhir) {
  const isi = baca();
  const ditonton = isi.ditonton.includes(t.id) ? isi.ditonton : [...isi.ditonton, t.id].slice(-800);
  tulis({ ditonton, terakhir: t });
}

const langgan = (f: () => void) => {
  pendengar.add(f);
  const dariTabLain = (e: StorageEvent) => { if (e.key === KUNCI) { simpanan = null; f(); } };
  window.addEventListener("storage", dariTabLain);
  return () => { pendengar.delete(f); window.removeEventListener("storage", dariTabLain); };
};

export function useTontonan(): Isi {
  return useSyncExternalStore(langgan, baca, () => KOSONG);
}
