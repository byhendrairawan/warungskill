import { Suspense } from "react";
import HargaJual from "./HargaJual";

export const metadata = { title: "Harga Ojol, Reseller & Paket" };

// Halaman statis (cepat & bisa dibuka offline); isian awal dibaca dari ?nama=&hpp=&jual= di sisi klien.
export default function Halaman() {
  return (
    <Suspense>
      <HargaJual />
    </Suspense>
  );
}
