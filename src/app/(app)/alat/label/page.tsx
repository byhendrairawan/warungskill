import { Suspense } from "react";
import { RESEP } from "@/data/resep";
import { bahanDenganHarga } from "@/lib/hitung";
import LabelKemasan, { type ResepLabel } from "./LabelKemasan";

export const metadata = { title: "Label Kemasan" };

// Hanya data yang perlu untuk label yang dikirim ke browser.
const DAFTAR: ResepLabel[] = RESEP.map((r) => ({
  slug: r.slug,
  nama: r.nama,
  kategori: r.kategori,
  nonHalal: !!r.nonHalal,
  hasil: r.hasil,
  satuan: r.satuan,
  bahan: r.bahan.flatMap(([k, q]) => {
    const b = bahanDenganHarga(k);
    return b ? [{ nama: b.nama, jumlah: q, satuan: b.satuan }] : [];
  }),
}));

export default function Halaman() {
  return (
    <Suspense>
      <LabelKemasan resep={DAFTAR} />
    </Suspense>
  );
}
