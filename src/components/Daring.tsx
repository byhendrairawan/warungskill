"use client";
import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/** Daftarkan service worker (produksi saja) dan tampilkan tanda saat offline. */
export function Daring() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const ubah = () => setOffline(!navigator.onLine);
    ubah();
    window.addEventListener("online", ubah);
    window.addEventListener("offline", ubah);
    return () => {
      window.removeEventListener("online", ubah);
      window.removeEventListener("offline", ubah);
    };
  }, []);
  if (!offline) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-tinta px-4 py-2 text-xs font-semibold text-krem">
      <WifiOff size={14} /> Kamu sedang offline. Resep & kalkulator tetap bisa dibuka, menyimpan data butuh internet.
    </div>
  );
}
