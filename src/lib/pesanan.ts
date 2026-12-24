// Pesanan pre-order (PO): status bayar DP/lunas, rekap masak per tanggal, pesan WA pengingat.
import { rupiah } from "@/lib/hitung";
import { sapaan } from "@/lib/nama";
import { cocokNomor } from "@/lib/wa";

export type ItemPesanan = { menu_id: string | null; nama: string; jumlah: number; harga: number; modal: number };

export type Pesanan = {
  id: string;
  pelanggan_id: string | null;
  nama: string;
  wa: string | null;
  ambil_tgl: string; // yyyy-mm-dd
  ambil_jam: string | null; // "10:00"
  items: ItemPesanan[];
  total: number;
  dibayar: number;
  status: "baru" | "selesai" | "batal";
  catatan: string | null;
  dicatat: boolean;
  created_at?: string;
};

export type StatusBayar = "belum" | "dp" | "lunas";

export const totalItem = (items: ItemPesanan[]) => items.reduce((s, i) => s + Math.max(0, i.jumlah) * Math.max(0, i.harga), 0);

export function statusBayar(p: Pick<Pesanan, "total" | "dibayar">): StatusBayar {
  if (p.dibayar >= p.total) return "lunas"; // termasuk pesanan gratis (total 0)
  return p.dibayar > 0 ? "dp" : "belum";
}

export const sisaBayar = (p: Pick<Pesanan, "total" | "dibayar">) => Math.max(0, Number(p.total) - Number(p.dibayar));

/** DP separuh harga, dibulatkan ke Rp500. Nominal kecil tidak boleh membulat sampai jadi lunas. */
export const dpSetengah = (total: number) => {
  const bulat = Math.round(total / 2 / 500) * 500;
  return bulat > 0 && bulat < total ? bulat : Math.round(total / 2);
};

/** Pesanan lama yang tetap harus tampil: belum diselesaikan, atau sudah diambil tapi belum lunas */
export const masihDiurus = (p: Pick<Pesanan, "status" | "total" | "dibayar">) => p.status === "baru" || (p.status === "selesai" && sisaBayar(p) > 0);

export const LABEL_BAYAR: Record<StatusBayar, string> = { belum: "Belum bayar", dp: "DP", lunas: "Lunas" };

/** Tambah n hari ke tanggal yyyy-mm-dd (tanpa geser zona waktu) */
export function tambahHari(tgl: string, n: number) {
  const [y, m, d] = tgl.split("-").map(Number);
  const x = new Date(Date.UTC(y, m - 1, d + n));
  return x.toISOString().slice(0, 10);
}

export type Kelompok = "terlambat" | "hari-ini" | "besok" | "nanti" | "belum-lunas" | "selesai";

export function kelompokPesanan(p: Pick<Pesanan, "ambil_tgl" | "status"> & Partial<Pick<Pesanan, "total" | "dibayar">>, hariIni: string): Kelompok {
  // Sudah diambil tapi masih ada sisa tagihan: tetap tampil terpisah supaya tidak lupa ditagih
  if (p.status === "selesai" && p.total != null && sisaBayar({ total: p.total, dibayar: p.dibayar ?? 0 }) > 0) return "belum-lunas";
  if (p.status !== "baru") return "selesai";
  if (p.ambil_tgl < hariIni) return "terlambat";
  if (p.ambil_tgl === hariIni) return "hari-ini";
  if (p.ambil_tgl === tambahHari(hariIni, 1)) return "besok";
  return "nanti";
}

/** Total yang belum dibayar pelanggan: pesanan aktif dan pesanan selesai yang belum lunas (yang batal tidak dihitung) */
export const totalPiutang = (d: Pick<Pesanan, "status" | "total" | "dibayar">[]) => d.filter((p) => p.status !== "batal").reduce((s, p) => s + sisaBayar(p), 0);

export const JUDUL_KELOMPOK: Record<Kelompok, string> = {
  terlambat: "Lewat jadwal, belum selesai",
  "hari-ini": "Diambil hari ini",
  besok: "Diambil besok",
  nanti: "Jadwal berikutnya",
  "belum-lunas": "Sudah diambil, belum lunas",
  selesai: "Selesai & batal",
};

/** Rekap masak: total tiap menu dari semua pesanan aktif di tanggal tsb, diurutkan terbanyak */
export function rekapMasak(daftar: Pesanan[], tgl: string) {
  const m = new Map<string, { nama: string; jumlah: number; pesanan: number }>();
  for (const p of daftar) {
    if (p.status === "batal" || p.ambil_tgl !== tgl) continue;
    for (const i of p.items) {
      if (!(i.jumlah > 0)) continue;
      const k = i.nama.trim().toLowerCase();
      const ada = m.get(k) ?? { nama: i.nama.trim(), jumlah: 0, pesanan: 0 };
      ada.jumlah += i.jumlah;
      ada.pesanan += 1;
      m.set(k, ada);
    }
  }
  return [...m.values()].sort((a, b) => b.jumlah - a.jumlah || a.nama.localeCompare(b.nama));
}

export const tglPanjang = (tgl: string) => new Date(tgl + "T00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });

const daftarItem = (p: Pesanan) => p.items.filter((i) => i.jumlah > 0).map((i) => `• ${i.nama} x${i.jumlah}`).join("\n");

export function teksKonfirmasi(p: Pesanan, usaha = "") {
  const sisa = sisaBayar(p);
  return [
    `Halo ${sapaan(p.nama)}, terima kasih sudah pesan${usaha ? ` di *${usaha}*` : ""} 🙏`,
    "",
    daftarItem(p),
    `Total: *${rupiah(p.total)}*`,
    p.dibayar > 0 ? `Sudah dibayar: ${rupiah(p.dibayar)}${sisa > 0 ? ` · sisa ${rupiah(sisa)}` : " (lunas)"}` : "",
    `Diambil: ${tglPanjang(p.ambil_tgl)}${p.ambil_jam ? ` jam ${p.ambil_jam}` : ""}`,
  ].filter((x) => x !== "").join("\n");
}

/** Nota setelah pesanan diambil: dikirim ke pelanggan sebagai bukti */
export function teksNota(p: Pesanan, usaha = "") {
  const sisa = sisaBayar(p);
  return [
    `*Nota pesanan${usaha ? ` ${usaha}` : ""}*`,
    `${p.nama}, ${tglPanjang(p.ambil_tgl)}`,
    "",
    ...p.items.filter((i) => i.jumlah > 0).map((i) => `• ${i.nama} ${i.jumlah} x ${rupiah(i.harga)} = ${rupiah(i.jumlah * i.harga)}`),
    `Total: *${rupiah(p.total)}*`,
    sisa > 0 ? `Dibayar ${rupiah(p.dibayar)}, sisa ${rupiah(sisa)}` : "Lunas",
    "",
    "Terima kasih 🙏",
  ].join("\n");
}

/** Isi formulir "Pesan lagi": menu yang sama, harga & modal mengikuti menu terbaru, belum dibayar. */
export function salinPesanan(p: Pesanan, menu: { id: string; nama: string; harga: number; modal: number }[], ambil_tgl: string): Omit<Pesanan, "id"> {
  const items = p.items.filter((i) => i.jumlah > 0).map((i) => {
    const m = menu.find((x) => x.id === i.menu_id);
    return m ? { ...i, nama: m.nama, harga: Number(m.harga), modal: Number(m.modal) } : { ...i, menu_id: null };
  });
  return { pelanggan_id: p.pelanggan_id, nama: p.nama, wa: p.wa, ambil_tgl, ambil_jam: p.ambil_jam, items, total: totalItem(items), dibayar: 0, status: "baru", catatan: p.catatan, dicatat: false };
}

/** Cari di nama pemesan, nomor WA, isi pesanan, dan catatan. Semua kata harus ada. */
export function cocokCari(p: Pesanan, q: string) {
  const isi = [p.nama, p.wa ?? "", p.catatan ?? "", ...p.items.map((i) => i.nama)].join(" ").toLowerCase();
  if (cocokNomor(q, p.wa)) return true; // 0812… dan 62812… nomor yang sama
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((k) => isi.includes(k));
}

export function teksPengingat(p: Pesanan, usaha = "") {
  const sisa = sisaBayar(p);
  return [
    `Halo ${sapaan(p.nama)} 👋 mengingatkan pesanan${usaha ? ` di *${usaha}*` : ""}:`,
    daftarItem(p),
    `Siap diambil ${tglPanjang(p.ambil_tgl)}${p.ambil_jam ? ` jam ${p.ambil_jam}` : ""}.`,
    sisa > 0 ? `Sisa pembayaran ${rupiah(sisa)} ya Kak. Terima kasih 🙏` : "Terima kasih 🙏",
  ].join("\n");
}

export function teksRekap(rekap: ReturnType<typeof rekapMasak>, tgl: string) {
  return [`*Rekap masak ${tglPanjang(tgl)}*`, ...rekap.map((r) => `• ${r.nama}: ${r.jumlah} (${r.pesanan} pesanan)`), "", "Dibuat dengan WarungSkill"].join("\n");
}
