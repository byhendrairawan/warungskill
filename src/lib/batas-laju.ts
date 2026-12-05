// Pembatas laju sederhana di memori server (per instance). Bukan pengganti kuota di database,
// tapi menahan banjir permintaan sebelum sampai ke database/AI.
export function buatPembatas(maks: number, jendelaMs: number) {
  const jejak = new Map<string, number[]>();
  return function boleh(kunci: string, sekarang = Date.now()): boolean {
    // Buang kunci lama supaya Map tidak terus membesar di server yang lama hidup
    if (jejak.size > 5000) for (const [k, v] of jejak) if (!v.some((t) => sekarang - t < jendelaMs)) jejak.delete(k);
    const arr = (jejak.get(kunci) ?? []).filter((t) => sekarang - t < jendelaMs);
    if (arr.length >= maks) return false;
    arr.push(sekarang);
    jejak.set(kunci, arr);
    return true;
  };
}
