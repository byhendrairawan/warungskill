"use client";
import { useEffect } from "react";
import { adaSesi, db } from "@/lib/db";
import { adaTertunda, galatJaringan, sinkronAntrean } from "@/lib/antrean";
import { cekPengingat, kirimKeSW } from "@/lib/pengingat";
import { laporGalat } from "@/lib/lapor";
import { tangkapPasang } from "@/lib/pasang";
import { muatKatalog } from "@/lib/katalog";

tangkapPasang(); // tangkap ajakan pasang app sedini mungkin

/**
 * Pekerjaan latar yang tidak terlihat:
 * - kirim catatan jualan yang tersimpan di HP saat offline, begitu internet kembali;
 * - tampilkan pengingat (catat jualan, pesanan diambil) yang sudah waktunya.
 */
export function LatarApp() {
  useEffect(() => {
    const sinkron = () => {
      if (!navigator.onLine || !adaSesi() || !adaTertunda()) return;
      db()
        .then(sinkronAntrean)
        .catch((e) => {
          if (!galatJaringan(e)) laporGalat(e, "sinkron-jualan-offline");
        });
    };
    const kembali = () => {
      if (document.visibilityState !== "visible") return;
      sinkron();
      cekPengingat().catch(() => {});
    };
    kembali();
    kirimKeSW();
    // Siapkan katalog resep di latar saat HP senggang, supaya halaman Resep/HPP langsung tampil
    const hemat = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const siapkan = setTimeout(() => {
      if (hemat) return;
      const f = () => muatKatalog().catch(() => {});
      if ("requestIdleCallback" in window) window.requestIdleCallback(f, { timeout: 5000 });
      else f();
    }, 3000);
    const jam = setInterval(() => cekPengingat().catch(() => {}), 60_000);
    window.addEventListener("online", sinkron);
    window.addEventListener("ws:sinkron-jualan", sinkron);
    document.addEventListener("visibilitychange", kembali);
    return () => {
      clearInterval(jam);
      clearTimeout(siapkan);
      window.removeEventListener("online", sinkron);
      window.removeEventListener("ws:sinkron-jualan", sinkron);
      document.removeEventListener("visibilitychange", kembali);
    };
  }, []);
  return null;
}
