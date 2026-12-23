// Draf hitungan HPP di perangkat: apa yang sedang diketik tidak hilang walau halaman tertutup, ditinggal, atau baterai habis.
import type { DataHpp } from "@/lib/hpp";

const LS = "ws_draf_hpp";
const MAKS = 5;

export type DrafHpp = { uid: string | null; waktu: number; d: DataHpp };

/** Kunci draf: id hitungan yang sedang diubah, atau "baru:<resep asal>" untuk hitungan yang belum tersimpan */
export const kunciDraf = (d: Pick<DataHpp, "id" | "dari_resep">) => d.id ?? `baru:${d.dari_resep ?? ""}`;

function semua(): Record<string, DrafHpp> {
  try {
    const x = JSON.parse(localStorage.getItem(LS) ?? "{}");
    return x && typeof x === "object" && !Array.isArray(x) ? x : {};
  } catch {
    return {};
  }
}

function tulis(x: Record<string, DrafHpp>) {
  try {
    const terbaru = Object.entries(x).sort((a, b) => b[1].waktu - a[1].waktu).slice(0, MAKS);
    localStorage.setItem(LS, JSON.stringify(Object.fromEntries(terbaru)));
  } catch {
    /* penyimpanan penuh / mode privat: draf dilewati */
  }
}

const sah = (x: DrafHpp | undefined, uid: string | null): x is DrafHpp => !!x && x.uid === uid && Array.isArray(x.d?.items);

/** Draf milik akun ini. Draf yang lebih tua dari versi server (`sejak`) diabaikan. */
export function bacaDraf(kunci: string, uid: string | null, sejak = 0): DrafHpp | null {
  const x = semua()[kunci];
  return sah(x, uid) && x.waktu > sejak ? x : null;
}

export function simpanDraf(kunci: string, uid: string | null, d: DataHpp) {
  tulis({ ...semua(), [kunci]: { uid, waktu: Date.now(), d } });
}

export function hapusDraf(kunci: string) {
  const x = semua();
  if (!(kunci in x)) return;
  delete x[kunci];
  tulis(x);
}

/** Draf hitungan baru yang belum pernah disimpan, terbaru dulu */
export const drafBaru = (uid: string | null) =>
  Object.entries(semua())
    .filter(([k, x]) => k.startsWith("baru:") && sah(x, uid))
    .map(([, x]) => x)
    .sort((a, b) => b.waktu - a.waktu);
