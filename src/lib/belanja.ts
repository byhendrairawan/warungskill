// Belanja gabungan: satu daftar belanja untuk beberapa resep sekaligus.
// Bahan yang sama dijumlahkan dulu baru dibulatkan ke kemasan pasar, jadi
// sisa tepung dari satu resep ikut terpakai resep lain dan modal lebih hemat.
import type { ResepKartu } from "@/data/kategori";
import { bahanDenganHarga, rupiah, type HargaOverride } from "@/lib/hitung";

export type Pilihan = { slug: string; batch: number };

export type BarisBelanja = {
  key: string;
  nama: string;
  jenis: "bahan" | "kemasan";
  pakai: number;
  satuan: string;
  beli: number;
  kemasanBeli: string;
  harga: number;
  sisa: number;
  untuk: string[];
};

export function formatJumlah(n: number, satuan: string) {
  const r = (x: number) => x.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  if (satuan === "gram" && n >= 1000) return `${r(n / 1000)} kg`;
  if (satuan === "ml" && n >= 1000) return `${r(n / 1000)} liter`;
  return `${r(n)} ${satuan}`;
}

export function belanjaGabungan(daftar: ResepKartu[], pilihan: Pilihan[], ov?: HargaOverride) {
  const peta = new Map(daftar.map((r) => [r.slug, r]));
  const pakai = new Map<string, { q: number; untuk: Set<string> }>();
  const resep: { slug: string; nama: string; emoji: string; batch: number; porsi: number; satuan: string }[] = [];
  let gas = 0;
  let terpisah = 0;

  for (const p of pilihan) {
    const r = peta.get(p.slug);
    const batch = Math.max(0, Math.floor(p.batch));
    if (!r || batch === 0) continue;
    resep.push({ slug: r.slug, nama: r.nama, emoji: r.emoji, batch, porsi: r.hasil * batch, satuan: r.satuan });
    gas += r.gasPerMasak * batch;
    terpisah += r.gasPerMasak * batch;
    for (const [k, q] of [...r.bahan, ...r.kemasan]) {
      const bh = bahanDenganHarga(k, ov);
      if (!bh) continue;
      const jumlah = q * batch;
      terpisah += Math.max(1, Math.ceil(jumlah / bh.isiBeli)) * bh.hargaBeli;
      const x = pakai.get(k) ?? { q: 0, untuk: new Set<string>() };
      x.q += jumlah;
      x.untuk.add(r.nama);
      pakai.set(k, x);
    }
  }

  const baris: BarisBelanja[] = [];
  for (const [k, { q, untuk }] of pakai) {
    const bh = bahanDenganHarga(k, ov)!;
    const beli = Math.max(1, Math.ceil(q / bh.isiBeli));
    baris.push({ key: k, nama: bh.nama, jenis: bh.jenis, pakai: q, satuan: bh.satuan, beli, kemasanBeli: bh.kemasanBeli, harga: beli * bh.hargaBeli, sisa: beli * bh.isiBeli - q, untuk: [...untuk] });
  }
  baris.sort((a, b) => (a.jenis === b.jenis ? b.harga - a.harga : a.jenis === "bahan" ? -1 : 1));

  const total = baris.reduce((s, x) => s + x.harga, 0) + gas;
  return { resep, baris, gas, total, terpisah, hemat: Math.max(0, terpisah - total) };
}

export function teksBelanja(h: ReturnType<typeof belanjaGabungan>) {
  const grup = (j: "bahan" | "kemasan") => h.baris.filter((x) => x.jenis === j).map((x) => `☐ ${x.nama}: ${x.beli} x ${x.kemasanBeli} (${rupiah(x.harga)})`);
  const kemasan = grup("kemasan");
  return [
    "*Daftar belanja gabungan*",
    ...h.resep.map((r) => `${r.emoji} ${r.nama}: ${r.batch}x masak (${r.porsi} ${r.satuan})`),
    "",
    "*Bahan:*",
    ...grup("bahan"),
    ...(kemasan.length ? ["", "*Kemasan:*", ...kemasan] : []),
    "",
    `Gas: ${rupiah(h.gas)}`,
    `*Total: ${rupiah(h.total)}*`,
    ...(h.hemat > 0 ? [`Hemat ${rupiah(h.hemat)} dibanding belanja per resep`] : []),
    "",
    "Dibuat dengan WarungSkill",
  ].join("\n");
}
