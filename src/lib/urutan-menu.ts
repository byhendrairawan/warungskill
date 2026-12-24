import type { Menu } from "@/lib/menu";

/** Pindahkan satu menu ke atas (-1) atau ke bawah (+1) */
export function geser<T>(d: T[], i: number, arah: -1 | 1): T[] {
  const j = i + arah;
  if (j < 0 || j >= d.length) return d;
  const b = [...d];
  [b[i], b[j]] = [b[j], b[i]];
  return b;
}

/** Hanya menu yang nomor urutnya berubah, supaya yang dikirim sedikit */
export const urutanBerubah = (d: Pick<Menu, "id" | "urutan">[]) => d.map((m, i) => ({ id: m.id, urutan: i + 1, lama: Number(m.urutan) || 0 })).filter((x) => x.urutan !== x.lama).map(({ id, urutan }) => ({ id, urutan }));

/** Menu baru ditaruh paling bawah bila urutannya sudah pernah diatur */
export const urutanBaru = (d: Pick<Menu, "urutan">[]) => {
  const maks = Math.max(0, ...d.map((m) => Number(m.urutan) || 0));
  return maks > 0 ? maks + 1 : 0;
};
