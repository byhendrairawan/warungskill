"use client";
import { useEffect, useState } from "react";
import { Ban, MessageCircle, Share2 } from "lucide-react";
import { IkonStruk } from "@/components/ikon";
import { Kosong, Kotak, Kolom, Lencana, RupiahInput, Segmen } from "@/components/dasar";
import { LembarBawah } from "@/components/ui";
import { useKonfirmasi } from "@/components/Umpan";
import type { CatatanTertunda } from "@/lib/antrean";
import { db } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { angka, rupiah } from "@/lib/hitung";
import { tglLokal } from "@/lib/menu";
import { LABEL_METODE, hitungLaci, jamTransaksi, ringkasMetode, teksStruk, totalTransaksi, type Metode, type Transaksi } from "@/lib/transaksi";

const LS_LACI = "ws_uang_awal";
const bukaWa = (teks: string) => `https://wa.me/?text=${encodeURIComponent(teks)}`;

/** Riwayat transaksi hari ini & hitungan tutup kasir */
export function RiwayatKasir({ buka, tutup, daftar, tertunda, usaha, uid, berubah }: { buka: boolean; tutup: () => void; daftar: Transaksi[]; tertunda: CatatanTertunda[]; usaha: string; uid?: string; berubah: () => void }) {
  const konfirmasi = useKonfirmasi();
  const [bagian, setBagian] = useState<"transaksi" | "tutup">("transaksi");
  const [proses, setProses] = useState("");
  const [galat, setGalat] = useState("");
  const [uangAwal, setUangAwal] = useState(0);
  const [dihitung, setDihitung] = useState(0);
  const kunciLaci = `${LS_LACI}:${uid ?? ""}`;
  useEffect(() => {
    if (!buka) return;
    // Dibaca ulang tiap dibuka: app yang dibiarkan terbuka semalaman tidak memakai uang awal kemarin
    let n = 0;
    try {
      const v = JSON.parse(localStorage.getItem(kunciLaci) ?? "null");
      if (v?.tgl === tglLokal()) n = Number(v.n) || 0;
    } catch {}
    setUangAwal(n);
    setDihitung(0);
  }, [kunciLaci, buka]);
  const ubahUangAwal = (n: number) => {
    setUangAwal(n);
    try {
      localStorage.setItem(kunciLaci, JSON.stringify({ tgl: tglLokal(), n }));
    } catch {}
  };

  // Yang belum terkirim ikut dihitung: uangnya sudah ada di laci
  const idServer = new Set(daftar.map((t) => t.id));
  const menunggu: Transaksi[] = tertunda.filter((t) => !idServer.has(t.id)).map((t) => ({ ...t, total: totalTransaksi(t.items), dibatalkan: null }));
  const idMenunggu = new Set(menunggu.map((t) => t.id));
  const semua = [...menunggu, ...daftar].sort((a, b) => b.waktu.localeCompare(a.waktu));
  const per = ringkasMetode(semua);
  const isiMetode = (Object.keys(per) as Metode[]).filter((k) => per[k].kali > 0);
  const laci = hitungLaci(uangAwal, per.tunai.total, dihitung);

  const batalkan = async (t: Transaksi) => {
    if (!(await konfirmasi({ judul: `Batalkan transaksi ${rupiah(t.total)}?`, isi: `Pukul ${jamTransaksi(t.waktu)}. Porsinya dikurangi dari catatan jualan.`, aksi: "Batalkan transaksi", batal: "Kembali", bahaya: true }))) return;
    setProses(t.id);
    setGalat("");
    try {
      const { error } = await (await db()).rpc("batal_transaksi", { p_id: t.id });
      if (error) throw error;
      berubah();
    } catch (e) {
      setGalat(pesanGalat(e, "Gagal membatalkan"));
    } finally {
      setProses("");
    }
  };

  const teksTutup = [
    `*Tutup kasir ${usaha}*`.trim(),
    new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    "",
    ...isiMetode.map((k) => `${LABEL_METODE[k]}: ${rupiah(per[k].total)} (${angka(per[k].kali)} transaksi)`),
    "",
    `Uang awal: ${rupiah(uangAwal)}`,
    `Seharusnya di laci: ${rupiah(laci.seharusnya)}`,
    ...(dihitung > 0 ? [`Uang dihitung: ${rupiah(dihitung)}`, laci.selisih === 0 ? "Pas" : `${laci.selisih > 0 ? "Lebih" : "Kurang"} ${rupiah(Math.abs(laci.selisih))}`] : []),
  ].join("\n");

  return (
    <LembarBawah buka={buka} tutup={tutup} judul="Kasir hari ini">
      <div className="mt-2">
        <Segmen label="Bagian kasir" pilihan={[{ k: "transaksi", t: "Transaksi" }, { k: "tutup", t: "Tutup kasir" }]} nilai={bagian} ubah={setBagian} />
      </div>
      {galat && <div className="mt-3"><Kotak nada="bahaya">{galat}</Kotak></div>}
      {bagian === "transaksi" ? (
        semua.length === 0 ? (
          <div className="mt-4"><Kosong ikon={IkonStruk} judul="Belum ada transaksi hari ini" teks="Transaksi dari mode Kasir cepat muncul di sini." /></div>
        ) : (
          <ul className="mt-3 space-y-2">
            {semua.map((t) => (
              <li key={t.id} className="kartu p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-caption text-teks-2">
                    <span className="font-bold tabular-nums">{jamTransaksi(t.waktu)}</span>
                    <Lencana>{LABEL_METODE[t.metode]}</Lencana>
                    {t.dibatalkan && <Lencana nada="bahaya">Dibatalkan</Lencana>}
                    {idMenunggu.has(t.id) && <Lencana nada="peringatan">Belum terkirim</Lencana>}
                  </div>
                  <p className={`shrink-0 font-extrabold tabular-nums ${t.dibatalkan ? "text-teks-3 line-through" : ""}`}>{rupiah(t.total)}</p>
                </div>
                <p className={`mt-1 text-sm ${t.dibatalkan ? "text-teks-3" : ""}`}>{t.items.map((i) => `${angka(i.jumlah)}× ${i.nama}`).join(", ")}</p>
                {!t.dibatalkan && (
                  <div className="mt-1 -mb-1.5 -ml-2 flex gap-1">
                    <a href={bukaWa(teksStruk(t, usaha))} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-brand-700 active:bg-brand-50"><MessageCircle size={16} aria-hidden />Kirim struk</a>
                    {t.metode !== "pesanan" && !idMenunggu.has(t.id) && (
                      <button type="button" disabled={proses === t.id} onClick={() => batalkan(t)} aria-label={`Batalkan transaksi ${rupiah(t.total)} pukul ${jamTransaksi(t.waktu)}`} className="flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-bahaya active:bg-bahaya-50 disabled:opacity-50"><Ban size={16} aria-hidden />{proses === t.id ? "Membatalkan..." : "Batalkan"}</button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="mt-3 space-y-3">
          <div className="nota">
            {isiMetode.length === 0 && <p className="py-2 text-sm text-teks-2">Belum ada transaksi hari ini.</p>}
            {isiMetode.map((k) => (
              <div key={k} className="nota-baris"><span className="text-teks-2">{LABEL_METODE[k]} · {angka(per[k].kali)} transaksi</span><span className="font-semibold tabular-nums">{rupiah(per[k].total)}</span></div>
            ))}
            <div className="nota-garis" />
            <div className="nota-baris text-base"><span className="font-bold">Total</span><span className="font-extrabold tabular-nums">{rupiah(isiMetode.reduce((s, k) => s + per[k].total, 0))}</span></div>
          </div>
          <div className="grid gap-3 min-[400px]:grid-cols-2">
            <Kolom label="Uang awal di laci"><RupiahInput value={uangAwal} onChange={ubahUangAwal} /></Kolom>
            <Kolom label="Uang di laci sekarang"><RupiahInput value={dihitung} onChange={setDihitung} /></Kolom>
          </div>
          <div className="kartu flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 p-4" role="status">
            <span className="text-sm text-teks-2">Seharusnya di laci</span>
            <span className="text-lg font-extrabold tabular-nums">{rupiah(laci.seharusnya)}</span>
            {dihitung > 0 && <span className={`w-full text-sm font-bold ${laci.selisih < 0 ? "text-bahaya" : laci.selisih === 0 ? "text-sukses" : "text-peringatan"}`}>{laci.selisih === 0 ? "Uang di laci pas." : laci.selisih > 0 ? `Uang lebih ${rupiah(laci.selisih)}. Cek transaksi yang belum dicatat.` : `Uang kurang ${rupiah(-laci.selisih)}. Cek kembalian atau uang yang dipakai belanja.`}</span>}
          </div>
          <p className="text-caption text-teks-2">Pesanan PO dan kasbon tidak dihitung sebagai uang laci, karena bisa lewat transfer atau DP.</p>
          <a href={bukaWa(teksTutup)} target="_blank" rel="noreferrer" className="tombol-2 w-full"><Share2 size={18} aria-hidden />Kirim ringkasan ke WhatsApp</a>
        </div>
      )}
    </LembarBawah>
  );
}
