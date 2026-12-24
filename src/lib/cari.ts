// Pencarian di seluruh app: semua kata harus ada, yang paling mirip namanya tampil lebih dulu.
const rapi = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

/** Makin kecil makin cocok; null = tidak cocok. `lain` = teks tambahan (keterangan, kata lain). */
export function skorCari(q: string, nama: string, lain = ""): number | null {
  const kata = rapi(q).split(/\s+/).filter(Boolean);
  if (!kata.length) return null;
  const n = rapi(nama);
  const semua = `${n} ${rapi(lain)}`;
  if (!kata.every((k) => semua.includes(k))) return null;
  const utuh = kata.join(" ");
  if (n === utuh) return 0;
  if (n.startsWith(utuh)) return 1;
  if (kata.every((k) => ` ${n}`.includes(` ${k}`))) return 2;
  if (kata.every((k) => n.includes(k))) return 3;
  return 4;
}

export function cariDi<T>(q: string, daftar: T[], teks: (x: T) => [nama: string, lain?: string], maks = 5): { isi: T[]; jumlah: number } {
  const kena = daftar.flatMap((x, i) => {
    const s = skorCari(q, ...teks(x));
    return s === null ? [] : [{ x, s, i }];
  });
  kena.sort((a, b) => a.s - b.s || a.i - b.i);
  return { isi: kena.slice(0, maks).map((k) => k.x), jumlah: kena.length };
}
