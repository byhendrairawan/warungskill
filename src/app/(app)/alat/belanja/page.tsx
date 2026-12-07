import type { Metadata } from "next";
import { Suspense } from "react";
import BelanjaGabungan from "./BelanjaGabungan";

export const metadata: Metadata = { title: "Belanja gabungan beberapa menu" };

export default function Halaman() {
  return (
    <Suspense>
      <BelanjaGabungan />
    </Suspense>
  );
}
