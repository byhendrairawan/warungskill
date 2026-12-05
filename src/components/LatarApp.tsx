"use client";
import { useEffect } from "react";
import { adaSesi, db } from "@/lib/db";
import { daftarTertunda, galatJaringan, sinkronAntrean } from "@/lib/antrean";
import { cekPengingat, kirimKeSW } from "@/lib/pengingat";
import { laporGalat } from "@/lib/lapor";
import { tangkapPasang } from "@/lib/pasang";

tangkapPasang(); // tangkap ajakan pasang app sedini mungkin

/**
 * Pekerjaan latar yang tidak terlihat:
 * - kirim catatan jualan yang tersimpan di HP saat offline, begitu internet kembali;
 * - tampilkan pengingat (catat jualan, pesanan diambil) yang sudah waktunya.
 */
export function LatarApp() {
  useEffect(() => {
    const sinkron = () => {
      if (!navigator.onLine || !adaSesi() || !daftarTertunda().length) return;
      db()
        .then(sinkronAntrean)
        .then((n) => {
          if (n) window.dispatchEvent(new Event("ws:jualan-terkirim"));
        })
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
    const jam = setInterval(() => cekPengingat().catch(() => {}), 60_000);
    window.addEventListener("online", sinkron);
    document.addEventListener("visibilitychange", kembali);
    return () => {
      clearInterval(jam);
      window.removeEventListener("online", sinkron);
      document.removeEventListener("visibilitychange", kembali);
    };
  }, []);
  return null;
}
