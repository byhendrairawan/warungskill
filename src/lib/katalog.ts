"use client";
// Pemuat katalog resep di browser: satu unduhan dipakai bersama semua halaman.
import { useEffect, useState } from "react";
import type { ResepKartu } from "@/data/kategori";

// Versi rilis di URL: rilis baru = alamat baru, jadi cache lama tidak pernah terpakai.
export const URL_KATALOG = `/data/katalog.json?v=${process.env.NEXT_PUBLIC_VERSI ?? "dev"}`;

let data: ResepKartu[] | undefined;
let janji: Promise<ResepKartu[]> | undefined;

export function muatKatalog(): Promise<ResepKartu[]> {
  if (data) return Promise.resolve(data);
  janji ??= fetch(URL_KATALOG)
    .then((r) => {
      if (!r.ok) throw new Error(`katalog ${r.status}`);
      return r.json() as Promise<ResepKartu[]>;
    })
    .then((d) => (data = d))
    .catch((e) => {
      janji = undefined; // boleh dicoba lagi
      throw e;
    });
  return janji;
}

/** Katalog resep; null selama dimuat. */
export function useKatalog() {
  const [resep, setResep] = useState<ResepKartu[] | null>(data ?? null);
  const [galat, setGalat] = useState(false);
  const [ulang, setUlang] = useState(0);
  useEffect(() => {
    if (resep) return;
    let batal = false;
    muatKatalog()
      .then((d) => !batal && setResep(d))
      .catch(() => !batal && setGalat(true));
    return () => {
      batal = true;
    };
  }, [resep, ulang]);
  return { resep, galat, ulang: () => { setGalat(false); setUlang((n) => n + 1); } };
}
