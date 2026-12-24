// Menyelesaikan pesanan PO: tandai selesai dan catat jualannya, tepat satu kali walau sinyal putus di tengah
// atau pesanan yang sama dibuka di dua HP.
import type { SupabaseClient } from "@supabase/supabase-js";
import { kirimAtauAntre } from "@/lib/antrean";
import type { Pesanan } from "@/lib/pesanan";

type Pilihan = { lunas: boolean; tanggal: string; uid?: string; /** menu yang masih ada; kosong = belum termuat */ menuAda: string[] };
/** "berubah" = pesanan sudah diubah, dibatalkan, atau dihapus di perangkat lain; tidak ada yang disimpan */
export type HasilTutup = { hasil: "terkirim" | "antre"; pesanan: Pesanan } | { hasil: "berubah" };

const rapikan = (p: Pesanan): Pesanan => ({ ...p, total: Number(p.total), dibayar: Number(p.dibayar), items: Array.isArray(p.items) ? p.items : [] });

export async function selesaikanPesanan(sb: SupabaseClient, p: Pesanan, { lunas, tanggal, uid, menuAda }: Pilihan): Promise<HasilTutup> {
  const isi = { status: "selesai" as const, dicatat: true, ...(lunas ? { dibayar: p.total } : {}), updated_at: new Date().toISOString() };
  const { data, error } = await sb.from("pesanan").update(isi).eq("id", p.id).eq("dicatat", false).eq("status", "baru").eq("total", p.total).select("*");
  if (error) throw error;
  let kini = (data as Pesanan[] | null)?.[0];
  const baruDitandai = !!kini;
  if (!kini) {
    // Tidak ada baris yang cocok. Kalau sudah ditandai selesai (HP lain, atau percobaan sebelumnya yang jawabannya
    // hilang di jalan), jualannya dikirim lagi: id transaksi = id pesanan, jadi server mengabaikan yang sudah ada.
    const { data: d, error: e } = await sb.from("pesanan").select("*").eq("id", p.id).maybeSingle();
    if (e) throw e;
    const ada = d as Pesanan | null;
    if (!ada?.dicatat || ada.status !== "selesai" || Number(ada.total) !== p.total) return { hasil: "berubah" };
    kini = ada;
    if (lunas && Number(ada.dibayar) !== p.total) {
      const { error: g } = await sb.from("pesanan").update({ dibayar: p.total, updated_at: isi.updated_at }).eq("id", p.id).eq("total", p.total);
      if (g) throw g;
      kini = { ...ada, dibayar: p.total };
    }
  }
  const pesanan = rapikan(kini);
  const items = pesanan.items.filter((i) => i.jumlah > 0).map((i) => ({ ...i, menu_id: i.menu_id && (!menuAda.length || menuAda.includes(i.menu_id)) ? i.menu_id : null }));
  if (!items.length) return { hasil: "terkirim", pesanan };
  try {
    const hasil = await kirimAtauAntre(sb, { id: p.id, tanggal, waktu: new Date().toISOString(), items, metode: "pesanan", diterima: null, uid });
    return { hasil, pesanan };
  } catch (e) {
    // Jualannya ditolak server: kembalikan tandanya supaya bisa dicoba lagi
    if (baruDitandai) await sb.from("pesanan").update({ status: "baru", dicatat: false, ...(lunas ? { dibayar: p.dibayar } : {}) }).eq("id", p.id);
    throw e;
  }
}
