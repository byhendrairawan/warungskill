// Nota & penawaran harga siap cetak dari satu pesanan.
import { sisaBayar, tambahHari, type Pesanan } from "@/lib/pesanan";

export type JenisNota = "nota" | "penawaran";

/** Nomor dokumen yang tetap sama setiap kali dibuka: tanggal ambil + potongan id pesanan */
export const nomorNota = (p: Pick<Pesanan, "id" | "ambil_tgl">, jenis: JenisNota) => `${jenis === "nota" ? "NOTA" : "PH"}/${p.ambil_tgl.replaceAll("-", "")}/${p.id.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase()}`;

export const tglLengkap = (tgl: string) => new Date(tgl + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

/** Penawaran berlaku sampai n hari lagi, tapi tidak melewati tanggal ambil */
export function berlakuSampai(hariIni: string, n: number, ambil: string) {
  const t = tambahHari(hariIni, n);
  return ambil >= hariIni && ambil < t ? ambil : t;
}

export const statusNota = (p: Pick<Pesanan, "total" | "dibayar">) => (sisaBayar(p) <= 0 ? "LUNAS" : p.dibayar > 0 ? "BELUM LUNAS (DP)" : "BELUM DIBAYAR");
