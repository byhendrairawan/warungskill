import type { ReactNode } from "react";
import { angka, rupiah } from "@/lib/hitung";
import { CARA_JUAL, nilaiRencana, type HasilRencana, type Peringatan, type Rencana } from "@/lib/rencana";

const Tabel = ({ baris }: { baris: [string, ReactNode][] }) => (
  <table className="mt-1 w-full"><tbody>
    {baris.map(([k, v]) => <tr key={k} className="border-b border-tinta/10"><td className="w-1/2 py-1 pr-3 align-top text-teks-2">{k}</td><td className="py-1 text-right align-top font-semibold [overflow-wrap:anywhere]">{v}</td></tr>)}
  </tbody></table>
);

/** Satu halaman A4, hanya terlihat saat dicetak atau disimpan sebagai PDF */
export function CetakRencana({ r, h, p, usaha }: { r: Rencana; h: HasilRencana; p: Peringatan[]; usaha: string }) {
  const tgl = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  return (
    <article className="laporan-cetak hidden text-caption leading-snug text-tinta print:block">
      <header className="border-b-2 border-tinta pb-2">
        <p className="text-xl font-extrabold">Rencana Usaha: {r.menu}</p>
        <p>{usaha ? `${usaha}, ` : ""}{tgl}</p>
      </header>
      <p className="mt-2 font-bold">{nilaiRencana(r).t}</p>
      <div className="mt-3 grid grid-cols-2 gap-6">
        <section>
          <h2 className="font-extrabold">Jualan</h2>
          <Tabel baris={[["Modal per " + r.satuan, rupiah(r.hpp)], ["Harga jual", rupiah(r.harga)], ["Cara jual", `${CARA_JUAL[r.cara].t}${r.komisi > 0 ? `, potongan ${angka(r.komisi)}%` : ""}`], ["Untung per " + r.satuan, rupiah(h.untungPorsi)], ["Hari jualan", `${angka(r.hariJualan)} hari sebulan`]]} />
        </section>
        <section>
          <h2 className="font-extrabold">Modal awal</h2>
          <Tabel baris={[["Alat", rupiah(r.alat)], ["Belanja pertama", rupiah(r.belanja)], ["Persiapan lain", rupiah(r.lain)], ["Kebutuhan awal", rupiah(h.modalPakai)], ["Uang tersedia", rupiah(r.modal)], [h.cadangan < 0 ? "Kurang" : "Cadangan", rupiah(Math.abs(h.cadangan))]]} />
        </section>
      </div>
      <h2 className="mt-4 font-extrabold">Sepi, biasa, ramai</h2>
      <table className="mt-1 w-full">
        <thead><tr className="border-y border-tinta/40 text-left"><th className="py-1">Keadaan</th><th className="text-right">Laku/hari</th><th className="text-right">Untung/hari</th><th className="text-right">Untung/bulan</th><th className="text-right">Balik modal</th></tr></thead>
        <tbody>{h.keadaan.map((k) => <tr key={k.k} className="border-b border-tinta/10"><td className="py-1">{k.t}</td><td className="text-right">{angka(k.porsi)}</td><td className="text-right">{rupiah(k.untungHari)}</td><td className="text-right">{rupiah(k.untungBulan)}</td><td className="text-right">{k.balikModal === null ? "Tidak kembali" : `${angka(k.balikModal)} hari jualan`}</td></tr>)}</tbody>
      </table>
      <h2 className="mt-4 font-extrabold">Harus laku berapa</h2>
      <Tabel baris={[["Supaya tidak rugi", h.porsiImpas === null ? "-" : `${angka(h.porsiImpas)} ${r.satuan} sehari`], [`Untuk untung ${rupiah(r.target)} sebulan`, h.porsiTarget === null ? "-" : `${angka(h.porsiTarget)} ${r.satuan} sehari`], ...(h.kapasitas > 0 ? [["Sanggup dimasak", `${angka(h.kapasitas)} ${r.satuan} sehari`] as [string, string]] : [])]} />
      {(r.pembeli || r.pesaing) && (
        <>
          <h2 className="mt-4 font-extrabold">Pembeli dan pesaing</h2>
          {r.pembeli && <p className="mt-1 [overflow-wrap:anywhere]">Pembeli: {r.pembeli}</p>}
          {r.pesaing && <p className="[overflow-wrap:anywhere]">Pesaing: {r.pesaing}</p>}
        </>
      )}
      {p.length > 0 && (
        <>
          <h2 className="mt-4 font-extrabold">Yang perlu dibereskan</h2>
          <ol className="mt-1 list-decimal space-y-1 pl-5">{p.map((x) => <li key={x.k}><b>{x.judul}.</b> {x.isi}</li>)}</ol>
        </>
      )}
      <p className="mt-4 border-t border-tinta/20 pt-1 text-caption text-teks-2">Semua angka perkiraan dari isian pemilik usaha, bukan jaminan hasil. Dibuat dengan WarungSkill.</p>
    </article>
  );
}
