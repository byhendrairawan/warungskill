// Stok bahan: peringatan hampir habis dan pengurangan stok setelah masak.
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

const kunci = (s: string) => s.trim().toLowerCase();

/**
 * Hitung stok setelah masak `kali` kali memakai bahan dari hitungan HPP.
 * Bahan dicocokkan lewat nama; satuan sejenis dikonversi (stok dalam kg, resep dalam gram).
 * Yang dipotong adalah berat kotor (termasuk susut), karena itulah yang keluar dari stok.
 * Satuan yang tidak bisa dikonversi (gram vs ml) dilaporkan supaya pengguna tahu.
 */
export function kurangiSetelahMasak(stok: Stok[], items: ItemHpp[], kali: number) {
  const perubahan: { id: string; nama: string; dari: number; jadi: number; satuan: string }[] = [];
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
    if (ada) ada.jadi = jadi;
    else perubahan.push({ id: s.id, nama: s.nama, dari, jadi, satuan: s.satuan });
  }
  return { perubahan, tidakCocok };
}

export function teksBelanjaStok(d: Stok[]) {
  const perlu = urutStok(d).filter((s) => levelStok(s) !== "aman");
  return ["*Bahan yang perlu dibeli*", ...perlu.map((s) => `• ${s.nama} (sisa ${angka(s.jumlah, 2)} ${s.satuan}${s.batas ? `, batas ${angka(s.batas, 2)}` : ""})`), "", "Dibuat dengan WarungSkill"].join("\n");
}
