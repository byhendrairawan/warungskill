"use client";
import { useCallback, useState } from "react";

/** Foto yang gagal dimuat (terhapus, internet putus) diganti tampilan cadangan, bukan ikon gambar rusak. */
export function useFotoGagal(url: string | null | undefined) {
  const [rusak, setRusak] = useState<string | null>(null);
  const tandai = useCallback(() => setRusak(url ?? null), [url]);
  // Foto dari HTML server bisa gagal sebelum React aktif, jadi onError tidak pernah terpanggil: cek juga saat dipasang
  const ref = useCallback((el: HTMLImageElement | null) => { if (el?.complete && el.naturalWidth === 0 && el.currentSrc) tandai(); }, [tandai]);
  return { gagal: !!url && rusak === url, props: { ref, onError: tandai } };
}
