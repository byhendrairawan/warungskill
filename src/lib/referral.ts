// Program referral: link ajak teman. Komisi dicatat saat teman membeli paket (diatur pemilik app).
export const LS_REF = "ws_ref";
/** Perkiraan komisi per teman yang membeli. Ubah di sini bila skema komisi berubah. */
export const KOMISI_PER_TEMAN = 30_000;

export const kodeSah = (k: string | null | undefined): k is string => !!k && /^[a-z0-9]{6,12}$/.test(k);

export const linkAjak = (asal: string, kode: string) => `${asal.replace(/\/$/, "")}/?ref=${kode}`;

export function teksAjak(link: string, nama?: string | null) {
  return [
    `Aku pakai *WarungSkill* buat usaha kuliner${nama ? ` (${nama})` : ""}: ada ratusan resep siap jual lengkap modalnya, kalkulator HPP, catat jualan, pesanan PO, sampai desain promosi.`,
    "",
    `Coba juga lewat link ini ya: ${link}`,
  ].join("\n");
}

export type BarisReferral = { status: "daftar" | "beli" | "dibayar"; komisi: number; created_at: string };

export function ringkasReferral(d: BarisReferral[]) {
  const beli = d.filter((x) => x.status !== "daftar");
  return {
    daftar: d.length,
    beli: beli.length,
    komisi: beli.reduce((s, x) => s + (Number(x.komisi) || KOMISI_PER_TEMAN), 0),
    dibayar: d.filter((x) => x.status === "dibayar").reduce((s, x) => s + (Number(x.komisi) || KOMISI_PER_TEMAN), 0),
  };
}
