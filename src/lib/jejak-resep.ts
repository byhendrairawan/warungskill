// Jejak resep di perangkat ini: resep yang terakhir dibuka dan catatan sendiri per resep.
const LS_DILIHAT = "ws_resep_dilihat";
const LS_CATATAN = "ws_resep_catatan";
const MAKS_DILIHAT = 10;
export const MAKS_CATATAN = 1000;

function baca<T>(k: string, sah: (x: unknown) => x is T, kosong: T): T {
  try {
    const x = JSON.parse(localStorage.getItem(k) ?? "null");
    return sah(x) ? x : kosong;
  } catch {
    return kosong;
  }
}
function tulis(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

const daftarTeks = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === "string");
const peta = (x: unknown): x is Record<string, string> => !!x && typeof x === "object" && !Array.isArray(x);

export const resepDilihat = () => baca(LS_DILIHAT, daftarTeks, []);
export const catatDilihat = (slug: string) => tulis(LS_DILIHAT, [slug, ...resepDilihat().filter((s) => s !== slug)].slice(0, MAKS_DILIHAT));

export const catatanResep = (slug: string) => {
  const c = baca(LS_CATATAN, peta, {});
  return Object.hasOwn(c, slug) ? String(c[slug]) : "";
};
/** false bila gagal tersimpan (penyimpanan HP penuh / mode privat) */
export function simpanCatatanResep(slug: string, teks: string) {
  const c = { ...baca(LS_CATATAN, peta, {}) };
  if (teks.trim()) c[slug] = teks.slice(0, MAKS_CATATAN);
  else delete c[slug];
  return tulis(LS_CATATAN, c);
}
