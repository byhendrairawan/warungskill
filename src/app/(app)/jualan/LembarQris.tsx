"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AngkaMuat } from "@/components/AngkaMuat";
import { Kotak, Tombol } from "@/components/dasar";
import { LembarBawah, Memuat } from "@/components/ui";
import { ambil } from "@/lib/db";
import { rupiah } from "@/lib/hitung";
import { ingat, simpanIngatan } from "@/lib/ingat";

/** QRIS milik penjual dengan nominal transaksi, untuk dipindai pembeli di depan kasir */
export function LembarQris({ buka, tutup, total, uid, lunas }: { buka: boolean; tutup: () => void; total: number; uid?: string; lunas: () => void }) {
  const [svg, setSvg] = useState<string | null>(null);
  const [alasan, setAlasan] = useState<"" | "belum" | "galat">("");
  useEffect(() => {
    if (!buka) return;
    let batal = false;
    setSvg(null);
    setAlasan("");
    (async () => {
      let qris = ingat<string>(uid, "qris");
      if (!qris) {
        const t = (await ambil((sb) => sb.from("toko").select("qris").eq("user_id", uid ?? "").maybeSingle())) as { qris?: string | null } | null;
        qris = t?.qris ?? null;
        if (qris) simpanIngatan(uid, "qris", qris);
      }
      if (batal) return;
      if (!qris) return setAlasan("belum");
      const [{ renderSVG }, { qrisDenganNominal }] = await Promise.all([import("uqr"), import("@/lib/qris")]);
      if (!batal) setSvg(renderSVG(qrisDenganNominal(qris, total), { border: 2 }));
    })().catch(() => {
      if (!batal) setAlasan("galat");
    });
    return () => {
      batal = true;
    };
  }, [buka, total, uid]);
  return (
    <LembarBawah buka={buka} tutup={tutup} judul="Bayar dengan QRIS">
      <p className="mt-1 text-center font-extrabold"><AngkaMuat teks={rupiah(total)} maks={2.25} /></p>
      {svg ? (
        <>
          <div role="img" aria-label={`Kode QRIS senilai ${rupiah(total)}`} className="mx-auto mt-3 w-72 max-w-full rounded-2xl bg-white p-2 shadow-lembut" dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="mt-3 text-center text-sm text-teks-2">Nominal sudah terisi. Cek uang masuk di aplikasi bank atau dompetmu sebelum menekan tombol di bawah.</p>
          <Tombol penuh className="mt-4" onClick={lunas}>Sudah dibayar, selesai</Tombol>
        </>
      ) : alasan ? (
        <div className="mt-3 space-y-3">
          <Kotak nada="info">{alasan === "belum" ? "QRIS usahamu belum dipasang. Unggah gambar QRIS sekali di Toko online, lalu kode bernominal muncul di sini." : "QRIS belum bisa ditampilkan. Periksa internet, atau pakai QRIS cetakmu."}</Kotak>
          {alasan === "belum" && <Link href="/toko-saya" className="tombol-2 w-full">Pasang QRIS di Toko online</Link>}
        </div>
      ) : (
        <div className="mt-3"><Memuat /></div>
      )}
    </LembarBawah>
  );
}
