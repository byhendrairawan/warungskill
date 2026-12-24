// Stok bahan: peringatan hampir habis dan pengurangan stok setelah masak.
import type { SupabaseClient } from "@supabase/supabase-js";
import { angka } from "@/lib/hitung";
import type { ItemHpp } from "@/lib/hpp";
import { beratKotor, konversi } from "@/lib/satuan";

export type Stok = { id: string; nama: string; satuan: string; jumlah: number; batas: number; updated_at?: string };

export type Level = "habis" | "menipis" | "aman";

export function levelStok(s: Pick<Stok, "jumlah" | "batas">): Level {
  if (s.jumlah <= 0) return "habis";
  if (s.batas > 0 && s.jumlah <= s.batas) return "menipis";
  return "aman";
}

/** Urutkan: habis dulu, lalu menipis, lalu aman (alfabetis di dalamnya) */
export function urutStok<T extends Pick<Stok, "nama" | "jumlah" | "batas">>(d: T[]): T[] {
  const bobot: Record<Level, number> = { habis: 0, menipis: 1, aman: 2 };
  return [...d].sort((a, b) => bobot[levelStok(a)] - bobot[levelStok(b)] || a.nama.localeCompare(b.nama));
}

/** Langkah tombol +/- menurut satuan: 1 kg sekaligus terlalu kasar untuk bahan yang dipakai per ons */
export const langkahStok = (satuan: string) => (satuan === "gram" || satuan === "ml" ? 100 : satuan === "kg" || satuan === "liter" ? 0.5 : 1);
export const bulatStok = (n: number) => Math.max(0, Math.round(n * 1000) / 1000);

/**
 * Tambah atau kurangi stok sebesar `selisih`, dihitung dari angka terbaru di server. Bila HP lain sempat mengubahnya,
 * selisihnya dipasang di atas angka baru, tidak menimpanya. Mengembalikan jumlah akhir.
 * `ulang` = percobaan sebelumnya gagal tanpa kepastian: bila server sudah di angka tujuan, tidak ditambah lagi.
 */
export async function ubahStok(sb: SupabaseClient, id: string, dari: number, selisih: number, ulang = false): Promise<number> {
  const tujuan = bulatStok(dari + selisih);
  let lama = dari;
  for (let n = 0; n < 4; n++) {
    const jadi = bulatStok(lama + selisih);
    const { data, error } = await sb.from("stok_bahan").update({ jumlah: jadi, updated_at: new Date().toISOString() }).eq("id", id).eq("jumlah", lama).select("id");
    if (error) throw error;
    if (data?.length) return jadi;
    const { data: kini, error: g } = await sb.from("stok_bahan").select("jumlah").eq("id", id).maybeSingle();
    if (g) throw g;
    if (!kini) throw new Error("Bahan ini sudah dihapus dari perangkat lain.");
    lama = Number(kini.jumlah);
    if (ulang && lama === tujuan) return lama;
  }
  throw new Error("Stok sedang diubah dari perangkat lain. Coba lagi.");
}

const kunci = (s: string) => s.trim().toLowerCase();

/**
 * Hitung stok setelah masak `kali` kali memakai bahan dari hitungan HPP.
 * Bahan dicocokkan lewat nama; satuan sejenis dikonversi (stok dalam kg, resep dalam gram).
 * Yang dipotong adalah berat kotor (termasuk susut), karena itulah yang keluar dari stok.
 * Satuan yang tidak bisa dikonversi (gram vs ml) dilaporkan supaya pengguna tahu.
 */
export function kurangiSetelahMasak(stok: Stok[], items: ItemHpp[], kali: number) {
  const perubahan: { id: string; nama: string; dari: number; jadi: number; /** yang dipakai, bisa lebih besar dari stok yang tercatat */ keluar: number; satuan: string }[] = [];
  const tidakCocok: string[] = [];
  const peta = new Map(stok.map((s) => [kunci(s.nama), s]));
  for (const i of items) {
    if (i.jenis === "lain" || !i.nama.trim() || !(i.pakai > 0)) continue;
    const s = peta.get(kunci(i.nama));
    const keluar = s ? konversi(beratKotor(i.pakai, i.susut) * kali, i.satuan, s.satuan) : null;
    if (!s || keluar === null) {
      tidakCocok.push(i.nama.trim());
      continue;
    }
    const dari = perubahan.find((p) => p.id === s.id)?.jadi ?? s.jumlah;
    const jadi = Math.max(0, Math.round((dari - keluar) * 1000) / 1000);
    const ada = perubahan.find((p) => p.id === s.id);
    if (ada) {
      ada.jadi = jadi;
      ada.keluar = bulatStok(ada.keluar + keluar);
    } else perubahan.push({ id: s.id, nama: s.nama, dari, jadi, keluar: bulatStok(keluar), satuan: s.satuan });
  }
  return { perubahan, tidakCocok };
}

export function teksBelanjaStok(d: Stok[]) {
  const perlu = urutStok(d).filter((s) => levelStok(s) !== "aman");
  return ["*Bahan yang perlu dibeli*", ...perlu.map((s) => `• ${s.nama} (sisa ${angka(s.jumlah, 2)} ${s.satuan}${s.batas ? `, batas ${angka(s.batas, 2)}` : ""})`), "", "Dibuat dengan WarungSkill"].join("\n");
}
