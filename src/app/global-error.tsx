"use client";
// Cadangan terakhir bila layout utama ikut error. Harus punya <html> sendiri dan tanpa CSS app.
import { useEffect, useState } from "react";
import { laporGalat } from "@/lib/lapor";

export default function GalatGlobal({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [kode, setKode] = useState("");
  useEffect(() => {
    setKode(laporGalat(error, "global-layout") || error.digest?.slice(0, 10) || "");
  }, [error]);
  return (
    <html lang="id">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#FFFAF5", color: "#2B1A12" }}>
        <main style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
          <div>
            <h1 style={{ fontSize: 24 }}>Ups, WarungSkill sedang error</h1>
            <p style={{ opacity: 0.75 }}>Coba muat ulang halaman. Kalau masih terjadi, periksa koneksi internetmu.</p>
            {kode && <p style={{ fontSize: 12, opacity: 0.7 }}>Kode error: <b>{kode}</b> (sudah otomatis dilaporkan)</p>}
            <button onClick={reset} style={{ marginTop: 16, padding: "12px 24px", borderRadius: 999, border: 0, background: "#C94A0A", color: "#fff", fontWeight: 700 }}>
              Coba lagi
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
