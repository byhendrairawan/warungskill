// Buku kasbon: siapa saja yang masih punya sisa bayar. Datanya dari tabel pesanan (status selesai, belum lunas),
// jadi kasbon dari kasir dan PO yang belum dilunasi terkumpul di satu tempat.
import type { SupabaseClient } from "@supabase/supabase-js";
import { kirimAtauAntre, type CatatanTertunda } from "@/lib/antrean";
import { angka, rupiah } from "@/lib/hitung";
import { sapaan } from "@/lib/nama";
import { sisaBayar, tglPanjang, totalItem, type Pesanan } from "@/lib/pesanan";

export type OrangKasbon = { kunci: string; nama: string; wa: string | null; pelanggan_id: string | null; catatan: Pesanan[]; sisa: number; tertua: string };

/** Kelompokkan catatan yang belum lunas per orang; utang terbesar di atas, catatan terlama lebih dulu. */
export function kelompokKasbon(daftar: Pesanan[]): OrangKasbon[] {
  const m = new Map<string, OrangKasbon>();
  const namaKunci = (p: Pesanan) => p.nama.trim().replace(/\s+/g, " ").toLowerCase();
  // Catatan tanpa pelanggan (daftar pelanggan sedang gagal dimuat, atau ditulis lewat jalan lain) ikut ke
  // pelanggan yang namanya sama, selama hanya ada satu. Kalau ada dua "Bu Ani", jangan menebak.
  const idNama = new Map<string, Set<string>>();
  for (const p of daftar) if (p.pelanggan_id) idNama.set(namaKunci(p), (idNama.get(namaKunci(p)) ?? new Set()).add(p.pelanggan_id));
  const kunciOrang = (p: Pesanan) => {
    if (p.pelanggan_id) return p.pelanggan_id;
    const ada = idNama.get(namaKunci(p));
    return ada?.size === 1 ? [...ada][0] : `nama:${namaKunci(p)}`;
  };
  for (const p of daftar) {
    const sisa = sisaBayar(p);
    if (p.status !== "selesai" || sisa <= 0) continue;
    const kunci = kunciOrang(p);
    const o = m.get(kunci) ?? { kunci, nama: p.nama.trim(), wa: null, pelanggan_id: p.pelanggan_id, catatan: [], sisa: 0, tertua: p.ambil_tgl };
    o.catatan.push(p);
    o.sisa += sisa;
    if (p.ambil_tgl < o.tertua) o.tertua = p.ambil_tgl;
    o.wa ??= p.wa;
    o.pelanggan_id ??= p.pelanggan_id;
    m.set(kunci, o);
  }
  for (const o of m.values()) o.catatan.sort((a, b) => a.ambil_tgl.localeCompare(b.ambil_tgl) || a.id.localeCompare(b.id));
  return [...m.values()].sort((a, b) => b.sisa - a.sisa || a.nama.localeCompare(b.nama));
}

/** Bagi uang yang diterima ke catatan terlama dulu. `lebih` = uang yang melebihi seluruh utang. */
export function bagiBayar(catatan: Pick<Pesanan, "id" | "total" | "dibayar">[], uang: number) {
  let sisaUang = Math.max(0, uang);
  const ubah: { id: string; dari: number; jadi: number }[] = [];
  for (const p of catatan) {
    const bayar = Math.min(sisaUang, sisaBayar(p));
    if (bayar <= 0) continue;
    ubah.push({ id: p.id, dari: Number(p.dibayar), jadi: Number(p.dibayar) + bayar });
    sisaUang -= bayar;
  }
  return { ubah, lebih: sisaUang };
}

export const umurHari = (tgl: string, hariIni: string) => Math.max(0, Math.round((Date.parse(hariIni) - Date.parse(tgl)) / 864e5));
export const teksUmur = (n: number) => (n === 0 ? "hari ini" : n === 1 ? "kemarin" : n < 60 ? `${angka(n)} hari lalu` : `${angka(Math.floor(n / 30))} bulan lalu`);

export function teksTagihKasbon(o: OrangKasbon, usaha = "") {
  return [
    `Halo ${sapaan(o.nama)}, ini catatan belanja${usaha ? ` di *${usaha}*` : ""} yang belum lunas:`,
    ...o.catatan.map((p) => `• ${tglPanjang(p.ambil_tgl)}: ${rupiah(sisaBayar(p))}`),
    `Total: *${rupiah(o.sisa)}*`,
    "",
    "Boleh dibayar tunai atau transfer kapan sempat. Terima kasih 🙏",
  ].join("\n");
}

export function teksTerimaBayar(nama: string, uang: number, sisa: number, usaha = "") {
  return `Halo ${sapaan(nama)}, pembayaran ${rupiah(uang)}${usaha ? ` untuk *${usaha}*` : ""} sudah diterima. ${sisa > 0 ? `Sisa catatan ${rupiah(sisa)}.` : "Catatannya sudah lunas."} Terima kasih 🙏`;
}

/** Baris tabel pesanan untuk satu kasbon. Statusnya langsung selesai karena barangnya sudah dibawa. */
export const barisKasbon = (x: Pick<CatatanTertunda, "id" | "tanggal" | "items">, o: { nama: string; wa: string | null; pelanggan_id: string | null }, dibayar: number) => {
  const total = totalItem(x.items);
  return { id: x.id, pelanggan_id: o.pelanggan_id, nama: o.nama, wa: o.wa, ambil_tgl: x.tanggal, ambil_jam: null, items: x.items, total, dibayar: Math.min(Math.max(0, dibayar), total), status: "selesai" as const, catatan: "Kasbon", dicatat: true };
};

/**
 * Catat kasbon dari kasir: utangnya dulu, baru jualannya. Bila sinyal putus di tengah, jualannya menunggu di HP
 * ("antre"). Bila jualannya ditolak, utangnya dihapus lagi supaya keduanya selalu sejalan.
 * Aman diulang dengan id yang sama: isian terakhir yang berlaku.
 */
export async function catatKasbon(sb: SupabaseClient, x: Omit<CatatanTertunda, "metode" | "diterima">, orang: { nama: string; wa: string | null; pelanggan_id: string | null }, dibayar: number) {
  const { error } = await sb.from("pesanan").upsert(barisKasbon(x, orang, dibayar));
  if (error) throw error;
  try {
    return await kirimAtauAntre(sb, { ...x, metode: "pesanan", diterima: null });
  } catch (e) {
    await sb.from("pesanan").delete().eq("id", x.id);
    throw e;
  }
}
