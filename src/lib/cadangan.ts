// Cadangan data: semua catatan usaha dalam satu berkas Excel, satu lembar per jenis data.
import type { SupabaseClient } from "@supabase/supabase-js";
import { ambilSemua } from "@/lib/db";
import { namaKategori } from "@/lib/keuangan";
import { LABEL_METODE, jamTransaksi, type Metode } from "@/lib/transaksi";
import type { Lembar, Sel } from "@/lib/xlsx";

type Baris = Record<string, unknown>;
type Tabel = { tabel: string; nama: string; urut: string; kolom: [string, (r: Baris) => Sel][]; /** Rincian per item: satu baris untuk tiap isi */ pecah?: string };

const teks = (k: string) => (r: Baris) => (r[k] == null ? "" : String(r[k]));
const nom = (k: string) => (r: Baris) => (r[k] == null ? "" : Number(r[k]));
const ya = (k: string) => (r: Baris) => (r[k] ? "Ya" : "Tidak");
const tgl = (k: string) => (r: Baris) => String(r[k] ?? "").slice(0, 10);
const isiPesanan = (r: Baris) => (Array.isArray(r.items) ? (r.items as { nama: string; jumlah: number }[]).map((i) => `${i.jumlah}x ${i.nama}`).join(", ") : "");

export const TABEL_CADANGAN: Tabel[] = [
  { tabel: "penjualan", nama: "Jualan", urut: "tanggal", kolom: [["Tanggal", teks("tanggal")], ["Menu", teks("nama_menu")], ["Porsi", nom("jumlah")], ["Harga", nom("harga")], ["Modal", nom("modal")], ["Uang masuk", (r) => Number(r.jumlah) * Number(r.harga)], ["Untung", (r) => Number(r.jumlah) * (Number(r.harga) - Number(r.modal))]] },
  { tabel: "transaksi", nama: "Transaksi kasir", urut: "tanggal", kolom: [["Tanggal", teks("tanggal")], ["Jam", (r) => jamTransaksi(String(r.waktu))], ["Isi", isiPesanan], ["Total", nom("total")], ["Cara bayar", (r) => LABEL_METODE[r.metode as Metode] ?? ""], ["Dibatalkan", ya("dibatalkan")]] },
  { tabel: "pengeluaran", nama: "Pengeluaran", urut: "tanggal", kolom: [["Tanggal", teks("tanggal")], ["Kategori", (r) => namaKategori(String(r.kategori))], ["Keterangan", teks("keterangan")], ["Jumlah", nom("jumlah")]] },
  { tabel: "pesanan", nama: "Pesanan", urut: "ambil_tgl", kolom: [["Tanggal ambil", teks("ambil_tgl")], ["Jam", teks("ambil_jam")], ["Nama", teks("nama")], ["WhatsApp", teks("wa")], ["Isi", isiPesanan], ["Total", nom("total")], ["Dibayar", nom("dibayar")], ["Status", teks("status")], ["Catatan", teks("catatan")]] },
  { tabel: "menu", nama: "Menu", urut: "created_at", kolom: [["Nama", teks("nama")], ["Harga", nom("harga")], ["Modal", nom("modal")], ["Keterangan", teks("deskripsi")], ["Tampil di toko", ya("tampil_toko")]] },
  { tabel: "pelanggan", nama: "Pelanggan", urut: "created_at", kolom: [["Nama", teks("nama")], ["WhatsApp", teks("wa")], ["Tanda", teks("tag")], ["Catatan", teks("catatan")]] },
  { tabel: "stok_bahan", nama: "Stok bahan", urut: "nama", kolom: [["Bahan", teks("nama")], ["Jumlah", nom("jumlah")], ["Satuan", teks("satuan")], ["Batas menipis", nom("batas")]] },
  { tabel: "hpp", nama: "Hitungan HPP", urut: "created_at", pecah: "items", kolom: [["Resep", teks("nama")], ["Porsi", nom("porsi")], ["Harga jual", nom("harga_jual")], ["Diubah", tgl("updated_at")], ["Bahan", (r) => String((r._isi as Baris | undefined)?.nama ?? "")], ["Dipakai", (r) => Number((r._isi as Baris | undefined)?.pakai ?? 0) || ""], ["Satuan", (r) => String((r._isi as Baris | undefined)?.satuan ?? "")], ["Isi kemasan", (r) => Number((r._isi as Baris | undefined)?.isiBeli ?? 0) || ""], ["Harga kemasan", (r) => Number((r._isi as Baris | undefined)?.hargaBeli ?? 0) || ""]] },
];

/** Ubah baris tabel jadi lembar Excel (pure) */
export function keLembar(t: Tabel, rows: Baris[]): Lembar {
  const semua = t.pecah ? rows.flatMap((r) => { const isi = r[t.pecah!]; return Array.isArray(isi) && isi.length ? isi.map((i) => ({ ...r, _isi: i as Baris })) : [r]; }) : rows;
  return { nama: t.nama, baris: [t.kolom.map(([j]) => j), ...semua.map((r) => t.kolom.map(([, f]) => f(r)))] };
}

/** Ambil semua data akun. Tabel yang belum dipasang dilewati; galat lain dilempar supaya cadangan tidak diam-diam bolong. */
export async function ambilCadangan(belumAda: (e: { code?: string; message?: string }) => boolean): Promise<Lembar[]> {
  const hasil = await Promise.all(
    TABEL_CADANGAN.map((t) =>
      ambilSemua<Baris>((sb: SupabaseClient) => sb.from(t.tabel).select("*").order(t.urut).order("id"))
        .then((rows) => keLembar(t, rows))
        .catch((e) => {
          if (belumAda(e)) return null;
          throw e;
        }),
    ),
  );
  return hasil.filter((x): x is Lembar => !!x);
}
