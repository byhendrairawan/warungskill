// Stok bahan: peringatan hampir habis dan pengurangan stok setelah masak.
import type { ItemHpp } from "@/lib/hpp";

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

const kunci = (s: string) => s.trim().toLowerCase();

/**
 * Hitung stok setelah masak `kali` kali memakai bahan dari hitungan HPP.
 * Hanya bahan dengan nama & satuan yang sama yang dikurangi; sisanya dilaporkan supaya pengguna tahu.
 */
export function kurangiSetelahMasak(stok: Stok[], items: ItemHpp[], kali: number) {
  const perubahan: { id: string; nama: string; dari: number; jadi: number; satuan: string }[] = [];
  const tidakCocok: string[] = [];
  const peta = new Map(stok.map((s) => [kunci(s.nama), s]));
  for (const i of items) {
    if (i.jenis === "lain" || !i.nama.trim() || !(i.pakai > 0)) continue;
    const s = peta.get(kunci(i.nama));
    if (!s || kunci(s.satuan) !== kunci(i.satuan)) {
      tidakCocok.push(i.nama.trim());
      continue;
    }
    const dari = perubahan.find((p) => p.id === s.id)?.jadi ?? s.jumlah;
    const jadi = Math.max(0, Math.round((dari - i.pakai * kali) * 100) / 100);
    const ada = perubahan.find((p) => p.id === s.id);
    if (ada) ada.jadi = jadi;
    else perubahan.push({ id: s.id, nama: s.nama, dari, jadi, satuan: s.satuan });
  }
  return { perubahan, tidakCocok };
}

export function teksBelanjaStok(d: Stok[]) {
  const perlu = urutStok(d).filter((s) => levelStok(s) !== "aman");
  return ["*Bahan yang perlu dibeli*", ...perlu.map((s) => `• ${s.nama} (sisa ${s.jumlah} ${s.satuan}${s.batas ? `, batas ${s.batas}` : ""})`), "", "Dibuat dengan WarungSkill"].join("\n");
}
