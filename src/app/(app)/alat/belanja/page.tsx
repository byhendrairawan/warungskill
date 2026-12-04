import type { Metadata } from "next";
import { Suspense } from "react";
import { DAFTAR_KARTU } from "@/data/katalog";
import BelanjaGabungan from "./BelanjaGabungan";

export const metadata: Metadata = { title: "Belanja gabungan beberapa menu" };

export default function Halaman() {
  return (
    <Suspense>
      <BelanjaGabungan resep={DAFTAR_KARTU} />
    </Suspense>
  );
}
