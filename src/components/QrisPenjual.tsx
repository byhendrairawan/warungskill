"use client";
import { useKonfirmasi } from "@/components/Umpan";
import { useState } from "react";
import { renderSVG } from "uqr";
import { db } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { cekQris } from "@/lib/qris";
import { QrCode, Trash2, Upload } from "lucide-react";

/** Baca isi kode QR dari foto/tangkapan layar. Dicoba di beberapa ukuran supaya poster besar tetap terbaca. */
async function bacaQr(file: File): Promise<string | null> {
  const { default: jsQR } = await import("jsqr");
  const bmp = await createImageBitmap(file);
  for (const maks of [1000, 1600, 700, 2400]) {
    const sk = Math.min(1, maks / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * sk), h = Math.round(bmp.height * sk);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(bmp, 0, 0, w, h);
    const r = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "attemptBoth" });
    if (r?.data) return r.data;
  }
  return null;
}

const kolomBelumAda = (e: { code?: string; message?: string } | null) => !!e && (e.code === "42703" || e.code === "PGRST204" || /qris/i.test(e.message ?? ""));

export function QrisPenjual({ userId, awal }: { userId: string; awal: string | null }) {
  const konfirmasi = useKonfirmasi();
  const [qris, setQris] = useState<string | null>(awal);
  const [pesan, setPesan] = useState("");
  const [proses, setProses] = useState(false);
  const info = qris ? cekQris(qris) : null;

  const simpan = async (nilai: string | null) => {
    const { error } = await db()
      .then((sb) => sb.from("toko").update({ qris: nilai }).eq("user_id", userId))
      .catch((e: unknown) => ({ error: e as { code?: string; message?: string } }));
    if (error) {
      setPesan(kolomBelumAda(error) ? "QRIS belum bisa disimpan: database perlu diperbarui dulu (migrasi-qris.sql). Hubungi admin aplikasi." : pesanGalat(error));
      return false;
    }
    setQris(nilai);
    return true;
  };

  const pilih = async (file: File) => {
    setPesan("");
    setProses(true);
    try {
      const isi = await bacaQr(file);
      if (!isi) return setPesan("Kode QR tidak terbaca. Pakai foto/tangkapan layar QRIS yang jelas dan tidak terpotong.");
      const c = cekQris(isi);
      if (!c.valid) return setPesan(c.alasan);
      if (c.dinamis) return setPesan("Ini QRIS sekali pakai (sudah ada nominalnya). Pakai QRIS statis dari aplikasi bank/dompet digitalmu.");
      if (await simpan(isi)) setPesan(`QRIS ${c.merchant} tersimpan. Pembeli akan melihat QRIS dengan nominal otomatis.`);
    } catch {
      setPesan("Gagal membaca gambar. Coba foto lain.");
    } finally {
      setProses(false);
    }
  };

  return (
    <section className="kartu mt-4 space-y-3 p-4">
      <h2 className="flex items-center gap-2 font-extrabold"><QrCode size={20} className="text-brand-700" />Terima bayar QRIS</h2>
      <p className="text-sm text-teks-2">Unggah QRIS statis dari aplikasi bank atau dompet digitalmu (GoPay Merchant, ShopeePay, DANA Bisnis, BRImo, dll.). Pembeli akan melihat QRIS yang nominalnya sudah terisi sesuai total belanja.</p>
      {info?.valid && (
        <div className="flex items-center gap-3 rounded-2xl bg-kertas p-3">
          <div className="size-20 shrink-0 rounded-lg bg-white p-1" dangerouslySetInnerHTML={{ __html: renderSVG(qris!, { border: 1 }) }} />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-bold">{info.merchant}</p>
            <p className="text-teks-2">{info.kota}</p>
            <p className="mt-0.5 text-xs font-semibold text-untung">QRIS aktif di tokomu</p>
          </div>
          <button aria-label="Hapus QRIS" className="grid size-10 place-items-center rounded-full text-cabai-600 hover:bg-black/5" onClick={async () => { if ((await konfirmasi({ judul: "Hapus QRIS dari toko?", isi: "Pembeli tidak bisa lagi membayar lewat QRIS di tokomu.", aksi: "Hapus", bahaya: true })) && (await simpan(null))) setPesan("QRIS dihapus dari toko."); }}><Trash2 size={18} /></button>
        </div>
      )}
      <label className={`tombol-2 w-full cursor-pointer ${proses ? "opacity-60" : ""}`}>
        <Upload size={18} />{proses ? "Membaca QR..." : qris ? "Ganti QRIS" : "Unggah gambar QRIS"}
        <input type="file" accept="image/*" className="hidden" disabled={proses} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pilih(f); }} />
      </label>
      {pesan && <p role="status" className="text-sm font-semibold text-brand-700">{pesan}</p>}
      <p className="text-xs text-teks-3">Uang langsung masuk ke rekening/dompet QRIS-mu. WarungSkill tidak memotong apa pun. Tetap cek mutasi sebelum pesanan diproses.</p>
    </section>
  );
}
