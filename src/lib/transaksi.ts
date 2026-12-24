// Transaksi kasir: metode bayar, ringkasan laci, dan teks struk untuk WhatsApp.
import { rupiah } from "@/lib/hitung";

export type ItemTransaksi = { menu_id: string | null; nama: string; jumlah: number; harga: number; modal: number };
/** "pesanan" = Pesanan PO yang ditandai selesai, atau kasbon dari kasir. Pembayarannya dicatat di tabel pesanan */
export type Metode = "tunai" | "qris" | "transfer" | "pesanan";
export type Transaksi = {
  id: string;
  tanggal: string; // yyyy-mm-dd
  waktu: string; // ISO
  items: ItemTransaksi[];
  total: number;
  metode: Metode;
  diterima: number | null;
  dibatalkan: string | null;
};

export const LABEL_METODE: Record<Metode, string> = { tunai: "Tunai", qris: "QRIS", transfer: "Transfer", pesanan: "PO & kasbon" };
export const METODE_KASIR = ["tunai", "qris", "transfer"] as const satisfies readonly Metode[];

export const totalTransaksi = (items: Pick<ItemTransaksi, "jumlah" | "harga">[]) => items.reduce((s, i) => s + i.jumlah * Number(i.harga), 0);
export const jamTransaksi = (iso: string) => new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

/** Uang masuk per metode (transaksi yang dibatalkan tidak dihitung) */
export function ringkasMetode(d: Pick<Transaksi, "metode" | "total" | "dibatalkan">[]) {
  const r: Record<Metode, { total: number; kali: number }> = { tunai: { total: 0, kali: 0 }, qris: { total: 0, kali: 0 }, transfer: { total: 0, kali: 0 }, pesanan: { total: 0, kali: 0 } };
  for (const x of d) {
    if (x.dibatalkan) continue;
    r[x.metode].total += Number(x.total);
    r[x.metode].kali++;
  }
  return r;
}

/** Tutup kasir: uang yang seharusnya ada di laci, dan selisihnya dengan uang yang dihitung */
export function hitungLaci(modalAwal: number, tunai: number, dihitung: number) {
  const seharusnya = modalAwal + tunai;
  return { seharusnya, selisih: dihitung - seharusnya };
}

/** Struk untuk dikirim lewat WhatsApp */
export function teksStruk(t: Pick<Transaksi, "waktu" | "items" | "total" | "metode" | "diterima">, usaha = "") {
  const w = new Date(t.waktu);
  const kembali = t.metode === "tunai" && t.diterima != null && t.diterima > t.total ? t.diterima - t.total : 0;
  return [
    `*${usaha || "Struk belanja"}*`,
    `${w.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}, ${jamTransaksi(t.waktu)}`,
    "",
    ...t.items.map((i) => `${i.jumlah}x ${i.nama}: ${rupiah(i.jumlah * i.harga)}`),
    "",
    `*Total ${rupiah(t.total)}*`,
    // Pembayaran PO & kasbon dicatat terpisah, jadi struknya tidak menyebut cara bayar
    ...(t.metode === "pesanan" ? [] : [`Bayar: ${LABEL_METODE[t.metode]}${kembali ? ` ${rupiah(t.diterima!)}, kembali ${rupiah(kembali)}` : ""}`]),
    "",
    "Terima kasih sudah belanja 🙏",
  ].join("\n");
}

/**
 * Tombol "uang diterima" yang masuk akal untuk satu total: uang pas, lalu lembaran atau gabungan lembaran
 * berikutnya. Rp115.000 -> pas, 120.000, 150.000, 200.000.
 */
export function pilihanUang(total: number): number[] {
  const atas = [10_000, 20_000, 50_000, 100_000]
    .filter((k) => k !== 20_000 || total < 20_000)
    .map((k) => (Math.floor(total / k) + 1) * k);
  return [...new Set([total, ...atas.sort((a, b) => a - b)])].slice(0, 4);
}
