"use client";
import { NumInput } from "@/components/ui";
import { useEffect, useState, useId } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { ambil } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import { rupiah } from "@/lib/hitung";
import { hargaOjol, hargaPaket, hargaReseller, untungDiOjol } from "@/lib/harga";
import type { Menu } from "@/lib/menu";
import { IkonLabelKemasan, IkonLangganan, IkonOjol } from "@/components/ikon";
import { Share2 } from "lucide-react";

// Komisi aplikasi berubah-ubah dan beda per kota & program; ini titik awal yang bisa diubah sendiri.
const KOMISI_AWAL = 20;

function Angka({ label, nilai, ubah, akhiran, petunjuk }: { label: string; nilai: number; ubah: (n: number) => void; akhiran?: string; petunjuk?: string }) {
  const id = useId();
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="flex">
        {!akhiran && <span className="grid place-items-center rounded-l-xl border border-r-0 border-garis bg-kertas px-2.5 text-sm text-teks-2">Rp</span>}
        <NumInput
          id={id}
          desimal={!!akhiran}
          className={`input ${akhiran ? "rounded-r-none" : "rounded-l-none"}`}
          value={nilai}
          placeholder="0"
          onChange={ubah}
        />
        {akhiran && <span className="grid place-items-center rounded-r-xl border border-l-0 border-garis bg-kertas px-2.5 text-sm text-teks-2">{akhiran}</span>}
      </div>
      {petunjuk && <p className="mt-1 text-caption text-teks-3">{petunjuk}</p>}
    </div>
  );
}

function Baris({ k, v, tebal, warna }: { k: string; v: string; tebal?: boolean; warna?: string }) {
  return (
    <div className={`nota-baris ${tebal ? "font-bold" : ""}`}>
      <span className={tebal ? "" : "text-teks-2"}>{k}</span>
      <span className={`tabular-nums ${warna ?? ""}`}>{v}</span>
    </div>
  );
}

const warnaUntung = (n: number) => (n > 0 ? "text-sukses" : "text-bahaya");

const angkaAman = (v: string | null) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n < 100_000_000 ? Math.round(n) : 0;
};

export default function HargaJual() {
  const q = useSearchParams();
  const awal = { nama: (q.get("nama") ?? "").slice(0, 80), hpp: angkaAman(q.get("hpp")), jual: angkaAman(q.get("jual")) };
  const { user } = useAuth();
  const [menu, setMenu] = useState<Menu[]>([]);
  const [nama, setNama] = useState(awal.nama);
  const [hpp, setHpp] = useState(awal.hpp);
  const [jual, setJual] = useState(awal.jual);
  const [komisi, setKomisi] = useState(KOMISI_AWAL);
  const [tambahOjol, setTambahOjol] = useState(0);
  const [diskonRes, setDiskonRes] = useState(20);
  const [isi, setIsi] = useState(3);
  const [diskonPaket, setDiskonPaket] = useState(10);
  const [kemasanPaket, setKemasanPaket] = useState(0);

  useEffect(() => {
    if (!user) return;
    ambil((sb) => sb.from("menu").select("*").order("urutan").order("created_at"))
      .then((data) => setMenu((data as Menu[]) ?? []))
      .catch((e) => laporGalat(e, "harga-jual:muat-menu"));
  }, [user]);

  const untung = jual - hpp;
  const siap = hpp > 0 && jual > 0;
  const oj = hargaOjol({ hpp, untung: Math.max(0, untung), komisi, biayaTambah: tambahOjol });
  const ojPolos = untungDiOjol({ hpp, harga: jual, komisi, biayaTambah: tambahOjol });
  const rs = hargaReseller({ hpp, hargaEcer: jual, diskon: diskonRes });
  const pk = hargaPaket({ hpp, hargaSatuan: jual, isi: Math.max(1, isi), diskon: diskonPaket, biayaKemasan: kemasanPaket });

  const teks = [
    `*Daftar harga ${nama || "menu"}*`,
    `Harga ecer: ${rupiah(jual)}`,
    `Harga di GoFood/GrabFood/ShopeeFood: ${rupiah(oj.harga)}`,
    `Harga reseller: ${rupiah(rs.harga)} (jual lagi ${rupiah(jual)})`,
    `Paket isi ${Math.max(1, isi)}: ${rupiah(pk.harga)} (hemat ${rupiah(pk.hemat)})`,
    "Dihitung dengan WarungSkill",
  ].join("\n");

  return (
    <main>
      <Header judul="Harga Ojol, Reseller & Paket" kembali="/alat" />
      <p className="-mt-2 mb-4 text-sm text-teks-2">Satu menu, beberapa harga. Pastikan untungmu tidak tergerus komisi aplikasi atau potongan reseller.</p>

      {menu.length > 0 && (
        <div className="gulir-x -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1">
          {menu.map((m) => (
            <button
              key={m.id}
              onClick={() => { setNama(m.nama); setHpp(Math.round(Number(m.modal))); setJual(Math.round(Number(m.harga))); }}
              className={`chip ${nama === m.nama ? "chip-aktif" : ""}`}
            >
              <span className="max-w-56 truncate">{m.nama}</span>
            </button>
          ))}
        </div>
      )}

      <section className="kartu space-y-3 p-4">
        <div>
          <label className="label" htmlFor="hj-nama">Nama menu</label>
          <input id="hj-nama" className="input" value={nama} placeholder="mis. Risol mayo" onChange={(e) => setNama(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Angka label="Modal per porsi (HPP)" nilai={hpp} ubah={setHpp} />
          <Angka label="Harga jual langsung" nilai={jual} ubah={setJual} />
        </div>
        {siap ? (
          <p className="text-sm">Untung jualan langsung: <b className={warnaUntung(untung)}>{rupiah(untung)}</b> per porsi</p>
        ) : (
          <p className="text-caption text-teks-3">Belum tahu modalnya? Hitung dulu di Kalkulator HPP, atau pilih menu jualanmu di atas.</p>
        )}
      </section>

      {siap && (
        <>
          <div className="lg:mt-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 xl:grid-cols-3">
          <section className="mt-6 lg:mt-0">
            <h2 className="flex items-center gap-2 text-lg font-bold"><IkonOjol size={20} strokeWidth={1.75} className="text-brand-700" />Harga di aplikasi pesan-antar</h2>
            <p className="mb-3 text-caption text-teks-2">GoFood, GrabFood, ShopeeFood memotong komisi dari harga menu. Naikkan harga supaya untungmu tetap sama.</p>
            <div className="grid grid-cols-2 gap-3">
              <Angka label="Komisi aplikasi" nilai={komisi} ubah={(n) => setKomisi(Math.min(n, 90))} akhiran="%" />
              <Angka label="Biaya ekstra/pesanan" nilai={tambahOjol} ubah={setTambahOjol} petunjuk="Kantong, sendok, stiker" />
            </div>
            <div className="nota mt-3">
              <Baris k="Harga menu di aplikasi" v={rupiah(oj.harga)} tebal />
              <Baris k={`Dipotong komisi ${komisi}%`} v={`−${rupiah(oj.potongan)}`} />
              <Baris k="Modal + biaya ekstra" v={`−${rupiah(hpp + tambahOjol)}`} />
              <div className="nota-garis" />
              <Baris k="Untung per porsi" v={rupiah(oj.untungBersih)} tebal warna={warnaUntung(oj.untungBersih)} />
            </div>
            <p className={`mt-2 text-sm ${ojPolos < untung ? "font-semibold text-bahaya" : "text-teks-2"}`}>
              Kalau tetap pakai harga {rupiah(jual)} di aplikasi, untungmu tinggal {rupiah(ojPolos)} per porsi{ojPolos <= 0 ? ", artinya rugi." : "."}
            </p>
            <p className="mt-1 text-caption text-teks-3">Besar komisi beda per aplikasi, kota, dan program promo. Cek angka pastinya di aplikasi mitra merchant masing-masing.</p>
          </section>

          <section className="mt-7 lg:mt-0">
            <h2 className="flex items-center gap-2 text-lg font-bold"><IkonLangganan size={20} strokeWidth={1.75} className="text-brand-700" />Harga reseller & titip jual</h2>
            <p className="mb-3 text-caption text-teks-2">Untuk warung, kantin, atau teman yang menjual ulang daganganmu dengan harga ecer.</p>
            <Angka label="Potongan untuk reseller" nilai={diskonRes} ubah={(n) => setDiskonRes(Math.min(n, 90))} akhiran="%" petunjuk={`Paling besar ±${rs.diskonMaks}% supaya kamu masih untung wajar.`} />
            <div className="nota mt-3">
              <Baris k="Harga ke reseller" v={rupiah(rs.harga)} tebal />
              <Baris k="Untungmu per porsi" v={rupiah(rs.untungKamu)} warna={warnaUntung(rs.untungKamu)} />
              <Baris k={`Untung reseller (jual ${rupiah(jual)})`} v={rupiah(rs.untungReseller)} />
            </div>
            {diskonRes > rs.diskonMaks && <p className="mt-2 text-sm font-semibold text-bahaya">Potongan terlalu besar, untungmu hampir habis. Coba kecilkan atau naikkan harga ecer.</p>}
          </section>

          <section className="mt-7 lg:mt-0">
            <h2 className="flex items-center gap-2 text-lg font-bold"><IkonLabelKemasan size={20} strokeWidth={1.75} className="text-brand-700" />Paket hemat</h2>
            <p className="mb-3 text-caption text-teks-2">Beli banyak lebih murah: menaikkan nilai belanja per pembeli.</p>
            <div className="grid grid-cols-3 gap-3">
              <Angka label="Isi paket" nilai={isi} ubah={(n) => setIsi(Math.min(Math.round(n), 100))} akhiran="pcs" />
              <Angka label="Diskon" nilai={diskonPaket} ubah={(n) => setDiskonPaket(Math.min(n, 90))} akhiran="%" />
              <Angka label="Kemasan" nilai={kemasanPaket} ubah={setKemasanPaket} />
            </div>
            <div className="nota mt-3">
              <Baris k={`Harga normal ${Math.max(1, isi)} porsi`} v={rupiah(pk.normal)} />
              <Baris k="Harga paket" v={rupiah(pk.harga)} tebal />
              <Baris k="Pembeli hemat" v={rupiah(pk.hemat)} />
              <div className="nota-garis" />
              <Baris k="Untungmu per paket" v={rupiah(pk.untung)} tebal warna={warnaUntung(pk.untung)} />
            </div>
          </section>
          </div>

          <a className="tombol-2 mt-6 w-full lg:mx-auto lg:flex lg:max-w-md" href={`https://wa.me/?text=${encodeURIComponent(teks)}`} target="_blank" rel="noreferrer">
            <Share2 size={18} />Bagikan daftar harga ke WhatsApp
          </a>
        </>
      )}
    </main>
  );
}
