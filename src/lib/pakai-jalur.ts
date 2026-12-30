"use client";
// Data usaha siswa untuk Jalur Mentor, evaluasi mingguan, dan Mentor AI: satu kali ambil, dipakai bersama.
import { useEffect, useMemo, useState } from "react";
import { useAuth, useChecklist } from "@/components/AuthProvider";
import { tabelBelumAda } from "@/components/TabJualan";
import { galatJaringan } from "@/lib/antrean";
import { ambil, ambilSemua } from "@/lib/db";
import { evaluasiMinggu, type JualRingkas } from "@/lib/evaluasi";
import { ingat, simpanIngatan } from "@/lib/ingat";
import { SINYAL_KOSONG, statusJalur, type Sinyal } from "@/lib/jalur";
import { laporGalat } from "@/lib/lapor";
import { tglLokal } from "@/lib/menu";
import { useRencana } from "@/lib/pakai-rencana";
import { tambahHari } from "@/lib/pesanan";

type DataUsaha = { jual: JualRingkas[]; menu: { nama: string; harga: number; modal: number }[]; hpp: number; pengeluaran: number; toko: boolean; stok: number; pelanggan: number };

async function muat(): Promise<DataUsaha> {
  const awal = tambahHari(tglLokal(), -60);
  // Satu tabel gagal tidak boleh mengosongkan yang lain; galat jaringan dilempar supaya data lama tetap dipakai
  const aman = <T,>(p: Promise<T>, ganti: T) => p.catch((e) => {
    if (galatJaringan(e)) throw e;
    if (!tabelBelumAda(e)) laporGalat(e, "jalur:muat");
    return ganti;
  });
  const hitung = (tabel: string) => aman(ambil((sb) => sb.from(tabel).select("*", { count: "exact", head: true }).then((r) => ({ data: r.count, error: r.error }))).then((n) => n ?? 0), 0);
  const [jual, menu, hpp, pengeluaran, toko, stok, pelanggan] = await Promise.all([
    aman(ambilSemua<JualRingkas>((sb) => sb.from("penjualan").select("tanggal,nama_menu,jumlah,harga,modal").gte("tanggal", awal).order("tanggal").order("id")), []),
    aman(ambil((sb) => sb.from("menu").select("nama,harga,modal").order("urutan").order("created_at").limit(50)).then((x) => (x ?? []) as DataUsaha["menu"]), []),
    hitung("hpp"),
    hitung("pengeluaran"),
    aman(ambil((sb) => sb.from("toko").select("aktif").maybeSingle()).then((x) => !!(x as { aktif?: boolean } | null)?.aktif), false),
    hitung("stok_bahan"),
    hitung("pelanggan"),
  ]);
  return { jual, menu, hpp, pengeluaran, toko, stok, pelanggan };
}

export function useJalur() {
  const { user, profil, siap: siapAkun } = useAuth();
  const uid = user?.id;
  const { data: centang, toggle } = useChecklist();
  const { rencana, siap: siapRencana } = useRencana();
  const [d, setD] = useState<DataUsaha | null>(() => ingat<DataUsaha>(uid, "jalur"));
  const [selesaiMuat, setSelesaiMuat] = useState(false);
  useEffect(() => {
    if (!siapAkun) return;
    if (!uid) return setSelesaiMuat(true);
    let batal = false;
    const lama = ingat<DataUsaha>(uid, "jalur");
    if (lama) setD(lama);
    muat()
      .then((x) => {
        if (batal) return;
        simpanIngatan(uid, "jalur", x);
        setD(x);
      })
      .catch((e) => {
        if (!galatJaringan(e)) laporGalat(e, "jalur:muat");
      })
      .finally(() => !batal && setSelesaiMuat(true));
    return () => {
      batal = true;
    };
  }, [uid, siapAkun]);

  const hariIni = tglLokal();
  const sinyal: Sinyal = useMemo(
    () => (d ? { rencana, hpp: d.hpp, hariJual: new Set(d.jual.filter((r) => r.jumlah > 0).map((r) => r.tanggal)).size, pengeluaran: d.pengeluaran, toko: d.toko, stok: d.stok, pelanggan: d.pelanggan } : { ...SINYAL_KOSONG, rencana }),
    [d, rencana],
  );
  const jalur = useMemo(() => statusJalur(sinyal, centang), [sinyal, centang]);
  const evaluasi = useMemo(() => (d ? evaluasiMinggu(d.jual, d.pengeluaran > 0, rencana, hariIni) : null), [d, rencana, hariIni]);
  return { sinyal, centang, toggle, jalur, evaluasi, rencana, menu: d?.menu ?? [], profil, siap: siapAkun && siapRencana && (!!d || selesaiMuat) };
}
