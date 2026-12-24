"use client";
import { NumInput } from "@/components/ui";
import { useKonfirmasi, useToast } from "@/components/Umpan";
import { pesanGalat } from "@/lib/galat";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import type { Resep } from "@/data/kategori";
import { balikModal, hitungResep, rupiah, angka } from "@/lib/hitung";
import { jadikanMenu as buatMenu } from "@/lib/jadikan-menu";
import { db } from "@/lib/db";
import Link from "next/link";
import { Check, Share2, ShoppingBasket, Store } from "lucide-react";

export default function RencanaJualan({ r }: { r: Resep }) {
  const toast = useToast();
  const konfirmasi = useKonfirmasi();
  const { harga, user } = useAuth();
  const router = useRouter();
  const [belumPunya, setBelumPunya] = useState<Set<string>>(new Set());
  const [hargaJual, setHargaJual] = useState(r?.hargaJual ?? 0);
  const [simpan, setSimpan] = useState<"" | "proses" | "ok">("");
  if (!r) return null;
  const h = hitungResep(r, harga, hargaJual);
  const modalAlat = h.alat.filter((a) => belumPunya.has(a.key)).reduce((s, a) => s + a.harga, 0);
  const modalMulai = h.totalBelanja + modalAlat;
  const bep = balikModal(modalMulai, h.untungPerPorsi);

  const teksWA = () => {
    const baris = h.belanja.map((b) => `• ${b.nama}: ${b.beli} x ${b.kemasanBeli} = ${rupiah(b.harga)}`);
    const alat = h.alat.filter((a) => belumPunya.has(a.key)).map((a) => `• ${a.nama}: ${rupiah(a.harga)}`);
    return [
      `*Rencana Jualan: ${r.nama}*`,
      `Modal mulai: ${rupiah(modalMulai)}`,
      `Untung per ${r.satuan}: ${rupiah(h.untungPerPorsi)} (jual ${rupiah(hargaJual)})`,
      Number.isFinite(bep) ? `Balik modal setelah ±${angka(bep)} ${r.satuan} laku` : "Harga jual masih di bawah modal",
      "",
      "*Daftar belanja:*",
      ...baris,
      `• Gas: ${rupiah(h.biayaGas)}`,
      ...(alat.length ? ["", "*Alat yang perlu dibeli:*", ...alat] : []),
      "",
      "Dibuat dengan WarungSkill",
    ].join("\n");
  };

  const jadikanMenu = async () => {
    if (!user) return router.push(`/masuk?mode=masuk&lanjut=/resep/${r.slug}/rencana`);
    setSimpan("proses");
    try {
      const hasil = await buatMenu(await db(), { nama: r.nama, harga: hargaJual, modal: Math.round(h.hppPerPorsi), emoji: r.emoji, deskripsi: r.deskripsi }, konfirmasi);
      setSimpan(hasil ? "ok" : "");
    } catch (e) {
      setSimpan("");
      toast(pesanGalat(e, "Gagal menambah menu"), { jenis: "galat" });
    }
  };

  const tombol = (
    <>
      <div className="grid grid-cols-2 gap-3">
        <a className="tombol-2" href={`https://wa.me/?text=${encodeURIComponent(teksWA())}`} target="_blank" rel="noreferrer"><Share2 size={18} />Kirim ke WA</a>
        <button className="tombol" onClick={jadikanMenu} disabled={simpan !== ""}>
          {simpan === "ok" ? <Check size={18} aria-hidden /> : <Store size={18} aria-hidden />}{simpan === "ok" ? "Sudah masuk menu" : simpan === "proses" ? "Menyimpan..." : "Jadikan menu jualan"}
        </button>
      </div>
      {simpan === "ok" && <p className="mt-2 text-center text-sm font-semibold text-untung">Tersimpan di menu jualan. Atur di Catat Jualan atau Toko Online.</p>}
    </>
  );

  return (
    <main>
      <Header judul="Rencana Jualan" kembali={`/resep/${r.slug}`} />
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <div className="lg:sticky lg:top-6">
      <section className="nota">
        <p className="pt-1 text-sm text-teks-3">Rencana jualan</p>
        <h2 className="text-xl font-bold leading-tight">{r.nama}</h2>
        <div className="nota-garis mt-3" />
        <div className="nota-baris"><span className="text-teks-2">Modal mulai (belanja + alat)</span><span className="font-semibold">{rupiah(modalMulai)}</span></div>
        <div className="nota-baris"><span className="text-teks-2">Untung per {r.satuan}</span><span className="font-semibold text-untung">{rupiah(h.untungPerPorsi)}</span></div>
        <div className="nota-garis" />
        <div className="nota-baris text-base">
          <span className="font-bold">Balik modal</span>
          <span className={`text-right font-extrabold ${Number.isFinite(bep) ? "" : "text-bahaya"}`}>
            {Number.isFinite(bep) ? `${angka(bep)} ${r.satuan}` : "Rugi"}
            <span className="block text-xs font-medium text-teks-3">{Number.isFinite(bep) ? `±${Math.ceil(bep / r.hasil)}x masak` : "Naikkan harga jual"}</span>
          </span>
        </div>
        <div className="border-t border-dashed border-tinta/25 pt-3 pb-1">
          <label className="label" htmlFor="rj-harga">Harga jual per {r.satuan}</label>
          <NumInput id="rj-harga" desimal={false} value={hargaJual} onChange={setHargaJual} />
          <p className="mt-1 text-xs text-teks-2">Harga pasaran {rupiah(r.hargaPasar[0])} sampai {rupiah(r.hargaPasar[1])}. HPP {rupiah(h.hppPerPorsi)}.</p>
        </div>
      </section>

      <div className="mt-4 hidden lg:block">{tombol}</div>
      </div>

      <div>
      <section className="kartu mt-4 p-4 lg:mt-0">
        <h3 className="judul text-lg font-bold">Daftar belanja</h3>
        <ul className="mt-2 divide-y divide-garis text-sm">
          {h.belanja.map((b) => (
            <li key={b.key} className="flex items-center justify-between gap-2 py-2">
              <span>
                {b.nama}
                <span className="block text-xs text-teks-3">Beli {b.beli} x {b.kemasanBeli}{b.jenis === "kemasan" ? " · kemasan" : ""}</span>
              </span>
              <b className="whitespace-nowrap">{rupiah(b.harga)}</b>
            </li>
          ))}
          <li className="flex justify-between py-2"><span>Gas sekali masak</span><b>{rupiah(h.biayaGas)}</b></li>
        </ul>
        <div className="mt-2 flex justify-between border-t border-dashed border-black/20 pt-2 font-bold">
          <span>Total belanja</span><span>{rupiah(h.totalBelanja)}</span>
        </div>
        <Link href={`/alat/belanja?resep=${r.slug}`} className="mt-3 flex min-h-11 items-center gap-2 rounded-2xl bg-brand-50 px-3 py-2.5 text-sm font-semibold text-brand-700"><ShoppingBasket size={18} aria-hidden />Masak beberapa menu sekaligus? Gabungkan daftar belanjanya</Link>
        <p className="mt-1 text-xs text-teks-3">Sisa bahan (mis. sisa tepung) bisa dipakai untuk masak berikutnya, jadi modal masak kedua lebih kecil: ±{rupiah(h.totalBatch)}.</p>
      </section>

      <section className="kartu mt-4 p-4">
        <h3 className="judul text-lg font-bold">Alat yang dibutuhkan</h3>
        <p className="text-caption text-teks-2">Centang alat yang <b>belum</b> kamu punya, biayanya ikut dihitung ke modal mulai.</p>
        <ul className="mt-2 space-y-1">
          {h.alat.map((a) => (
            <li key={a.key}>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-brand-600"
                  checked={belumPunya.has(a.key)}
                  onChange={() => {
                    const s = new Set(belumPunya);
                    if (s.has(a.key)) s.delete(a.key);
                    else s.add(a.key);
                    setBelumPunya(s);
                  }}
                />
                <span className="min-w-0 flex-1">{a.nama}</span>
                <span className="text-teks-2">{rupiah(a.harga)}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-4 lg:hidden">{tombol}</div>
      </div>
      </div>
    </main>
  );
}
