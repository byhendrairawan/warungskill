import { Suspense } from "react";
import { RESEP } from "@/data/resep";
import { bahanDenganHarga } from "@/lib/hitung";
import AsistenHalal, { type ResepHalal } from "./AsistenHalal";

export const metadata = { title: "Asisten Halal Self-Declare" };

// Hanya nama resep & nama bahannya yang dikirim ke browser (tanpa langkah/harga).
const DAFTAR: ResepHalal[] = RESEP.map((r) => ({
  slug: r.slug,
  nama: r.nama,
  nonHalal: !!r.nonHalal,
  bahan: r.bahan.map(([k]) => bahanDenganHarga(k)?.nama).filter((n): n is string => !!n),
}));

export default function Halaman() {
  return (
    <Suspense>
      <AsistenHalal resep={DAFTAR} />
    </Suspense>
  );
}
