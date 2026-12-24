// Pelanggan: ringkasan belanja dari pesanan PO dan penanda "sudah lama tidak pesan".
import { tambahHari, type ItemPesanan } from "@/lib/pesanan";

export type Pelanggan = { id: string; nama: string; wa: string | null; catatan: string | null; tag: string | null; created_at: string };
export type Statistik = { n: number; total: number; terakhir: string };

/** Dianggap lama tidak pesan setelah sekian hari sejak pesanan terakhir */
export const HARI_LAMA = 30;

export function ringkasBelanja(ps: { pelanggan_id: string | null; total: number; ambil_tgl: string; catatan?: string | null }[]) {
  const s: Record<string, Statistik> = {};
  for (const p of ps) {
    // Utang pindahan dari buku tulis bukan pesanan baru
    if (!p.pelanggan_id || p.catatan === "Utang lama") continue;
    const x = (s[p.pelanggan_id] ??= { n: 0, total: 0, terakhir: "" });
    x.n++;
    x.total += Number(p.total) || 0;
    if (p.ambil_tgl > x.terakhir) x.terakhir = p.ambil_tgl;
  }
  return s;
}

export const lamaTidakPesan = (s: Statistik | undefined, hariIni: string) => !!s && s.terakhir <= tambahHari(hariIni, -HARI_LAMA);

/** Menu yang paling banyak dipesan satu pelanggan, dari pesanan yang tidak batal */
export function menuKesukaan(ps: { status: string; items: ItemPesanan[] }[], maks = 3) {
  const m = new Map<string, { nama: string; jumlah: number }>();
  for (const p of ps) {
    if (p.status === "batal" || !Array.isArray(p.items)) continue;
    for (const i of p.items) {
      if (!i.menu_id || !(i.jumlah > 0)) continue; // ongkir & item bebas tidak dihitung
      const x = m.get(i.menu_id) ?? { nama: i.nama, jumlah: 0 };
      x.jumlah += i.jumlah;
      m.set(i.menu_id, x);
    }
  }
  return [...m.values()].sort((a, b) => b.jumlah - a.jumlah).slice(0, maks);
}
