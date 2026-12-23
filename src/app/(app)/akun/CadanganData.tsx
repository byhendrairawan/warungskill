"use client";
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Tombol } from "@/components/dasar";
import { tabelBelumAda } from "@/components/TabJualan";
import { useToast } from "@/components/Umpan";
import { pesanGalat } from "@/lib/galat";
import { angka } from "@/lib/hitung";
import { tglLokal } from "@/lib/menu";

/** Unduh semua catatan usaha ke satu berkas Excel, supaya pemilik punya salinan sendiri */
export function CadanganData({ uid, usaha }: { uid: string; usaha: string }) {
  const toast = useToast();
  const [proses, setProses] = useState(false);
  const [terakhir, setTerakhir] = useState("");
  const kunci = `ws_cadangan:${uid}`;
  useEffect(() => {
    try {
      setTerakhir(localStorage.getItem(kunci) ?? "");
    } catch {}
  }, [kunci]);
  const unduh = async () => {
    setProses(true);
    try {
      const [{ ambilCadangan }, { buatXlsx }] = await Promise.all([import("@/lib/cadangan"), import("@/lib/xlsx")]);
      const lembar = await ambilCadangan(tabelBelumAda);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([buatXlsx(lembar)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      a.download = `cadangan-${(usaha || "warungskill").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "warungskill"}-${tglLokal()}.xlsx`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      setTerakhir(tglLokal());
      try {
        localStorage.setItem(kunci, tglLokal());
      } catch {}
      toast(`Cadangan diunduh: ${angka(lembar.reduce((s, l) => s + l.baris.length - 1, 0))} baris data`);
    } catch (e) {
      toast(pesanGalat(e, "Gagal mengunduh cadangan"), { jenis: "galat" });
    } finally {
      setProses(false);
    }
  };
  return (
    <section aria-labelledby="judul-cadangan" className="kartu mt-4 p-4">
      <h2 id="judul-cadangan" className="text-base font-extrabold">Cadangan data</h2>
      <p className="mt-1 text-sm text-teks-2">Unduh jualan, pengeluaran, pesanan, menu, pelanggan, stok, dan HPP dalam satu berkas Excel.</p>
      <Tombol varian="kedua" penuh ikon={Download} memuat={proses} onClick={unduh} className="mt-3">{proses ? "Menyiapkan berkas" : "Unduh semua data"}</Tombol>
      {terakhir && <p className="mt-2 text-caption text-teks-2">Terakhir diunduh {new Date(`${terakhir}T00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>}
    </section>
  );
}
