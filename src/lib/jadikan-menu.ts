// "Jadikan menu" dari HPP dan Rencana Jualan. Menu bernama sama diperbarui, bukan dibuat kembarannya:
// dua "Risol Mayo" membuat kasir membingungkan dan laporan terpecah.
import type { SupabaseClient } from "@supabase/supabase-js";
import { BATAS } from "@/lib/batas";
import { rupiah } from "@/lib/hitung";

type Baris = { nama: string; harga: number; modal: number; emoji?: string; deskripsi?: string };
type Tanya = (o: { judul: string; isi?: string; aksi?: string }) => Promise<boolean>;

/** Hasil null = pengguna membatalkan. Melempar galat bila gagal. */
export async function jadikanMenu(sb: SupabaseClient, x: Baris, tanya: Tanya): Promise<"baru" | "diperbarui" | null> {
  const nama = x.nama.trim().slice(0, BATAS.menu.nama) || "Menu baru";
  const { data, error: eCari } = await sb.from("menu").select("id,nama,harga,modal").ilike("nama", nama.replace(/[\\%_]/g, "\\$&")).limit(1);
  if (eCari) throw eCari;
  const ada = (data as { id: string; nama: string; harga: number; modal: number }[] | null)?.[0];
  if (ada) {
    const ya = await tanya({
      judul: `${ada.nama} sudah ada di menu`,
      isi: `Harga jual ${rupiah(Number(ada.harga))} jadi ${rupiah(x.harga)}, modal ${rupiah(Number(ada.modal))} jadi ${rupiah(x.modal)}.`,
      aksi: "Perbarui",
    });
    if (!ya) return null;
    const { error } = await sb.from("menu").update({ harga: x.harga, modal: x.modal }).eq("id", ada.id);
    if (error) throw error;
    return "diperbarui";
  }
  const { error } = await sb.from("menu").insert({ ...x, nama, ...(x.deskripsi ? { deskripsi: x.deskripsi.slice(0, BATAS.menu.deskripsi) } : {}) });
  if (error) throw error;
  return "baru";
}
