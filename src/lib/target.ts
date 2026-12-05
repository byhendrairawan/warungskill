// Target harian: dari target untung per hari, hitung berapa porsi yang harus terjual.

export type MenuTarget = { nama: string; harga: number; modal: number; porsi?: number };

export type HasilTarget = {
  untungPerPorsi: number; // rata-rata tertimbang
  biayaHarian: number;
  porsi: number; // total porsi yang perlu terjual
  omzet: number;
  perMenu: { nama: string; porsi: number; untung: number }[];
  mustahil: boolean; // semua menu rugi / untung 0
};

/**
 * @param target untung bersih yang diinginkan per hari
 * @param biayaBulanan biaya tetap per bulan (sewa, gaji, listrik) yang dibagi ke hari jualan
 * @param hariJualan jumlah hari jualan per bulan
 * Porsi tiap menu dibagi menurut porsi (bobot) yang biasa laku; tanpa bobot, dibagi rata.
 */
export function hitungTarget(target: number, menu: MenuTarget[], biayaBulanan = 0, hariJualan = 26): HasilTarget {
  const aktif = menu.filter((m) => m.harga > 0);
  const biayaHarian = hariJualan > 0 ? Math.max(0, biayaBulanan) / hariJualan : 0;
  const bobot = aktif.map((m) => (m.porsi && m.porsi > 0 ? m.porsi : 1));
  const totalBobot = bobot.reduce((s, b) => s + b, 0);
  const untungPerPorsi = totalBobot ? aktif.reduce((s, m, i) => s + (m.harga - m.modal) * bobot[i], 0) / totalBobot : 0;
  const perlu = Math.max(0, target) + biayaHarian;
  if (untungPerPorsi <= 0 || !aktif.length) return { untungPerPorsi, biayaHarian, porsi: 0, omzet: 0, perMenu: [], mustahil: perlu > 0 };
  const porsi = Math.ceil(perlu / untungPerPorsi - 1e-9);
  // Bagi porsi sesuai bobot, lalu pastikan jumlahnya pas dan untungnya tetap mencapai target
  const perMenu = aktif.map((m, i) => ({ nama: m.nama, porsi: Math.floor((porsi * bobot[i]) / totalBobot), untung: m.harga - m.modal }));
  let sisa = porsi - perMenu.reduce((s, x) => s + x.porsi, 0);
  const urutUntung = perMenu.map((_, i) => i).sort((a, b) => perMenu[b].untung - perMenu[a].untung);
  for (let k = 0; sisa > 0; k++, sisa--) perMenu[urutUntung[k % urutUntung.length]].porsi++;
  while (perMenu.reduce((s, x) => s + x.porsi * x.untung, 0) < perlu - 1e-6) perMenu[urutUntung[0]].porsi++;
  const total = perMenu.reduce((s, x) => s + x.porsi, 0);
  const omzet = perMenu.reduce((s, x, i) => s + x.porsi * aktif[i].harga, 0);
  return { untungPerPorsi, biayaHarian, porsi: total, omzet, perMenu: perMenu.map((x) => ({ ...x, untung: x.untung * x.porsi })), mustahil: false };
}

export type SimpanTarget = { untung: number; biayaBulanan: number; hariJualan: number };
export const LS_TARGET = "ws_target";

export function bacaTarget(): SimpanTarget | null {
  try {
    const v = JSON.parse(localStorage.getItem(LS_TARGET) ?? "null");
    return v && typeof v.untung === "number" ? v : null;
  } catch {
    return null;
  }
}
export function tulisTarget(t: SimpanTarget) {
  try {
    localStorage.setItem(LS_TARGET, JSON.stringify(t));
  } catch {}
}
