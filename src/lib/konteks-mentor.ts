// Ringkasan keadaan siswa untuk Mentor AI, supaya jawabannya memakai angka usahanya sendiri.
import type { HasilEvaluasi } from "@/lib/evaluasi";
import { angka, rupiah } from "@/lib/hitung";
import type { statusJalur } from "@/lib/jalur";
import { CARA_JUAL, hitungRencana, periksaRencana, rencanaTerisi, type Rencana } from "@/lib/rencana";

export const MAKS_KONTEKS = 2500;
type Isi = {
  namaUsaha?: string | null;
  kota?: string | null;
  rencana: Rencana | null;
  jalur: ReturnType<typeof statusJalur> | null;
  evaluasi: HasilEvaluasi | null;
  menu: { nama: string; harga: number; modal: number }[];
  /** Tugas atau kasus yang sedang dibuka */
  topik?: string;
};

export function konteksMentor(x: Isi): string {
  const b: string[] = [];
  if (x.topik) b.push(`Sedang membahas: ${x.topik}`);
  if (x.namaUsaha) b.push(`Nama usaha: ${x.namaUsaha}`);
  if (x.kota) b.push(`Kota: ${x.kota}`);
  if (x.jalur?.aktif) b.push(`Tahap: ${x.jalur.aktif.i + 1} dari ${x.jalur.tahap.length} (${x.jalur.aktif.tahap.judul}). Tugas berikutnya: ${x.jalur.berikut.slice(0, 3).map((t) => t.t).join("; ")}`);
  else if (x.jalur) b.push("Tahap: semua tahap sudah selesai");
  const r = x.rencana;
  if (r && rencanaTerisi(r)) {
    const h = hitungRencana(r);
    b.push(
      `Rencana usaha: ${r.menu}, modal per ${r.satuan} ${rupiah(r.hpp)}, harga ${rupiah(r.harga)}, cara jual ${CARA_JUAL[r.cara].t}${r.komisi ? ` (potongan ${angka(r.komisi)}%)` : ""}, untung per ${r.satuan} ${rupiah(h.untungPorsi)}`,
      `Uang modal ${rupiah(r.modal)}, kebutuhan awal ${rupiah(h.modalPakai)}, cadangan ${rupiah(h.cadangan)}, biaya tetap ${rupiah(r.biayaBulanan)}/bulan, ${angka(r.hariJualan)} hari jualan/bulan, ${angka(r.jamPerHari)} jam/hari`,
      `Perkiraan laku ${angka(r.porsi)}/hari; ${h.keadaan.map((k) => `${k.t.toLowerCase()} ${rupiah(k.untungHari)}/hari`).join(", ")}; target ${rupiah(r.target)}/bulan`,
    );
    const p = periksaRencana(r, h);
    if (p.length) b.push(`Catatan rencana: ${p.map((q) => q.judul).join("; ")}`);
    if (r.pembeli) b.push(`Calon pembeli: ${r.pembeli}`);
    if (r.pesaing) b.push(`Pesaing: ${r.pesaing}`);
  } else b.push("Rencana usaha: belum diisi");
  if (x.menu.length) b.push(`Menu jualan: ${x.menu.slice(0, 8).map((m) => `${m.nama} (jual ${rupiah(Number(m.harga))}, modal ${Number(m.modal) > 0 ? rupiah(Number(m.modal)) : "belum diisi"})`).join("; ")}`);
  const e = x.evaluasi;
  if (e) b.push(`7 hari terakhir: ${angka(e.ini.hari)} hari tercatat, ${angka(e.ini.porsi)} porsi, uang masuk ${rupiah(e.ini.omzet)}, untung dari modal menu ${rupiah(e.ini.untung)}. Temuan: ${e.temuan.map((t) => t.judul).join("; ")}`);
  else b.push("Jualan: belum ada catatan");
  return b.join("\n").slice(0, MAKS_KONTEKS);
}
