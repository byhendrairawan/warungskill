"use client";
import { createElement, type ComponentType } from "react";
import type { ResepKartu } from "@/data/kategori";
import { Header } from "@/components/Nav";
import { GagalMuat, Memuat } from "@/components/ui";
import { useKatalog } from "@/lib/katalog";

/** Bungkus komponen yang butuh prop `resep`: katalog dimuat dulu (dengan judul halaman tetap tampil). */
export function denganKatalog<P extends { resep: ResepKartu[] }>(K: ComponentType<P>, judul: string, kembali?: string) {
  function DenganKatalog(props: Omit<P, "resep">) {
    const { resep, galat, ulang } = useKatalog();
    if (resep) return createElement(K, { ...(props as P), resep });
    return createElement(
      "main",
      null,
      createElement(Header, { judul, kembali }),
      galat ? createElement(GagalMuat, { pesan: "Daftar resep gagal dimuat. Periksa internet.", onUlang: ulang }) : createElement(Memuat),
    );
  }
  DenganKatalog.displayName = `DenganKatalog(${K.displayName ?? K.name})`;
  return DenganKatalog;
}
