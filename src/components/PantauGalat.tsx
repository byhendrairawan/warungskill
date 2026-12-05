"use client";
import { useEffect } from "react";
import { laporGalat } from "@/lib/lapor";

const KUNCI_MUAT_ULANG = "ws_muat_ulang_chunk";

/** Tangkap error yang lolos dari komponen (skrip gagal, promise tanpa catch) lalu laporkan ke server. */
export function PantauGalat() {
  useEffect(() => {
    const tangani = (e: unknown) => {
      const pesan = e instanceof Error ? e.message : String((e as { message?: unknown })?.message ?? e);
      // Setelah rilis baru, HP yang masih membuka versi lama bisa gagal memuat potongan skrip.
      // Muat ulang sekali saja supaya otomatis pindah ke versi terbaru.
      if (/ChunkLoadError|Loading chunk [\w-]+ failed|Failed to fetch dynamically imported module/i.test(pesan)) {
        try {
          if (!sessionStorage.getItem(KUNCI_MUAT_ULANG)) {
            sessionStorage.setItem(KUNCI_MUAT_ULANG, "1");
            location.reload();
            return;
          }
        } catch {}
      }
      laporGalat(e, "global");
    };
    const onError = (ev: ErrorEvent) => tangani(ev.error ?? ev.message);
    const onReject = (ev: PromiseRejectionEvent) => tangani(ev.reason);
    // Bila halaman sudah berjalan normal 15 detik, izinkan muat ulang otomatis lagi di rilis berikutnya
    const t = setTimeout(() => { try { sessionStorage.removeItem(KUNCI_MUAT_ULANG); } catch {} }, 15000);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onReject);
    return () => {
      clearTimeout(t);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onReject);
    };
  }, []);
  return null;
}
