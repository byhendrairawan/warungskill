"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Kolom, Kotak, RupiahInput, Tombol } from "@/components/dasar";
import { LembarBawah } from "@/components/ui";
import { BATAS } from "@/lib/batas";
import { idBaru } from "@/lib/antrean";
import { ambilSemua, db } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { rupiah } from "@/lib/hitung";
import { catatKasbon } from "@/lib/kasbon";
import { tglLokal } from "@/lib/menu";
import { totalTransaksi, type ItemTransaksi } from "@/lib/transaksi";

type Pelanggan = { id: string; nama: string; wa: string | null };
export type HasilKasbon = { id: string; tanggal: string; waktu: string; items: ItemTransaksi[]; nama: string; sisa: number; antre: boolean };

/** Kasir: pembeli membawa barang sekarang, bayar nanti */
export function LembarKasbon({ uid, buka, tutup, items, selesai }: { uid?: string; buka: boolean; tutup: () => void; items: ItemTransaksi[]; selesai: (h: HasilKasbon) => void }) {
  // Id bertahan sampai kasbonnya benar-benar tercatat, juga bila lembar ditutup lalu dibuka lagi setelah sinyal
  // putus: percobaan berikutnya menimpa catatan yang mungkin sudah sampai, bukan membuat utang kedua.
  const calon = useRef({ id: "", jalan: false });
  return (
    <LembarBawah buka={buka} tutup={tutup} judul="Bayar nanti (kasbon)">
      {buka && <Isi uid={uid} calon={calon} items={items} selesai={selesai} />}
    </LembarBawah>
  );
}

function Isi({ uid, calon, items, selesai }: { uid?: string; calon: RefObject<{ id: string; jalan: boolean }>; items: ItemTransaksi[]; selesai: (h: HasilKasbon) => void }) {
  const total = totalTransaksi(items);
  const [pelanggan, setPelanggan] = useState<Pelanggan[]>([]);
  const [nama, setNama] = useState("");
  const [wa, setWa] = useState("");
  const [bayar, setBayar] = useState(0);
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState("");
  useEffect(() => {
    ambilSemua<Pelanggan>((sb) => sb.from("pelanggan").select("id,nama,wa").order("nama").order("id"))
      .then(setPelanggan)
      .catch(() => {}); // daftar nama hanya mempercepat isian
  }, []);
  const kenal = pelanggan.find((p) => p.nama.trim().toLowerCase() === nama.trim().toLowerCase());
  const sisa = Math.max(0, total - bayar);

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proses) return;
    if (!nama.trim()) return setGalat("Isi nama yang berutang.");
    if (sisa <= 0) return setGalat("Sudah lunas. Pilih Tunai, QRIS, atau Transfer saja.");
    if (calon.current.jalan) return setGalat("Kasbon sebelumnya masih dicatat. Tunggu sebentar.");
    calon.current.jalan = true;
    calon.current.id ||= idBaru();
    setProses(true);
    setGalat("");
    try {
      const sb = await db();
      const nomor = wa.replace(/[^\d+]/g, "") || kenal?.wa || null;
      let pelanggan_id = kenal?.id ?? null;
      if (!pelanggan_id) {
        const { data } = await sb.from("pelanggan").insert({ nama: nama.trim(), wa: nomor }).select("id,nama,wa").single();
        if (data) {
          pelanggan_id = data.id;
          setPelanggan((d) => [...d, data as Pelanggan]);
        }
      }
      const x = { id: calon.current.id, tanggal: tglLokal(), waktu: new Date().toISOString(), items };
      const hasil = await catatKasbon(sb, { ...x, uid }, { nama: nama.trim(), wa: nomor, pelanggan_id }, bayar);
      calon.current.id = "";
      selesai({ ...x, nama: nama.trim(), sisa, antre: hasil === "antre" });
    } catch (e) {
      setGalat(pesanGalat(e, "Kasbon belum tercatat"));
      setProses(false);
    } finally {
      calon.current.jalan = false;
    }
  };

  return (
    <form onSubmit={simpan} className="mt-2 space-y-3">
      <datalist id="kasbon-pelanggan">{pelanggan.map((p) => <option key={p.id} value={p.nama} />)}</datalist>
      <Kolom label="Nama"><input list="kasbon-pelanggan" className="input" autoComplete="off" maxLength={BATAS.pesanan.nama} value={nama} placeholder="mis. Bu Rina" onChange={(e) => setNama(e.target.value)} /></Kolom>
      {!kenal?.wa && <Kolom label="WhatsApp (opsional)" bantuan="Untuk mengirim pengingat bayar"><input className="input" inputMode="tel" maxLength={BATAS.pesanan.wa} value={wa} placeholder="0812…" onChange={(e) => setWa(e.target.value)} /></Kolom>}
      <Kolom label="Dibayar sekarang (opsional)"><RupiahInput value={bayar} onChange={setBayar} /></Kolom>
      <div className="flex items-baseline justify-between rounded-2xl bg-white p-3 ring-1 ring-garis"><span className="text-sm">Sisa kasbon</span><b className="text-xl tabular-nums">{rupiah(sisa)}</b></div>
      {galat && <Kotak nada="bahaya">{galat}</Kotak>}
      <Tombol type="submit" penuh memuat={proses}>{proses ? "Mencatat..." : "Catat kasbon"}</Tombol>
    </form>
  );
}
