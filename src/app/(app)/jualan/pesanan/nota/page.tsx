"use client";
import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { Kolom, Kotak, Segmen, Tombol } from "@/components/dasar";
import { IkonStruk } from "@/components/ikon";
import { Header } from "@/components/Nav";
import { GagalMuat, Memuat, PerluMasuk } from "@/components/ui";
import { ambil } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { angka, rupiah } from "@/lib/hitung";
import { tglLokal } from "@/lib/menu";
import { berlakuSampai, nomorNota, statusNota, tglLengkap, type JenisNota } from "@/lib/nota";
import { sisaBayar, tglPanjang, type Pesanan } from "@/lib/pesanan";

const LS = "ws_nota";
const HARI_BERLAKU = 7;
type Isian = { alamat: string; bayar: string };

export default function HalamanNota() {
  const { user, siap, profil } = useAuth();
  const [p, setP] = useState<Pesanan | null>(null);
  const [galat, setGalat] = useState("");
  const [ulang, setUlang] = useState(0);
  const [jenis, setJenis] = useState<JenisNota>("nota");
  const [isian, setIsian] = useState<Isian>({ alamat: "", bayar: "" });
  useEffect(() => {
    if (!user) return;
    try {
      const v = JSON.parse(localStorage.getItem(LS) ?? "null");
      // HP yang dipakai bergantian: rekening akun lain jangan ikut tercetak
      if (v && (!v.uid || v.uid === user.id)) setIsian({ alamat: String(v.alamat ?? ""), bayar: String(v.bayar ?? "") });
    } catch {}
  }, [user]);
  const ubah = (q: Partial<Isian>) => {
    const baru = { ...isian, ...q };
    setIsian(baru);
    try {
      localStorage.setItem(LS, JSON.stringify({ ...baru, uid: user?.id }));
    } catch {}
  };
  useEffect(() => {
    if (!user) return;
    const id = new URLSearchParams(window.location.search).get("id");
    setGalat("");
    if (!id) return setGalat("Pesanan tidak ditemukan. Buka nota dari kartu pesanannya.");
    ambil((sb) => sb.from("pesanan").select("*").eq("id", id).maybeSingle())
      .then((d) => {
        if (!d) return setGalat("Pesanan tidak ditemukan. Mungkin sudah dihapus.");
        const x = d as Pesanan;
        setP({ ...x, total: Number(x.total), dibayar: Number(x.dibayar), items: Array.isArray(x.items) ? x.items : [] });
        if (x.status === "baru" && Number(x.dibayar) <= 0) setJenis("penawaran");
      })
      .catch((e) => setGalat(pesanGalat(e, "Gagal memuat pesanan")));
  }, [user, ulang]);

  const judul = <Header judul="Nota pesanan" kembali="/jualan/pesanan" />;
  if (siap && !user) return <main>{judul}<PerluMasuk pesan="Masuk untuk mencetak nota" ikon={IkonStruk} /></main>;
  if (galat) return <main>{judul}<GagalMuat pesan={galat} onUlang={galat.startsWith("Gagal") ? () => setUlang((n) => n + 1) : undefined} /></main>;
  if (!p) return <main>{judul}<Memuat /></main>;

  const hariIni = tglLokal();
  const usaha = profil?.nama_usaha || "Usaha saya";
  const items = p.items.filter((i) => i.jumlah > 0);
  const nota = jenis === "nota";
  const sisa = sisaBayar(p);
  return (
    <main>
      <div className="print:hidden">
        {judul}
      </div>
      <div className="dua-kolom print:block">
      <div className="kolom-kanan print:hidden">
        <Segmen label="Jenis dokumen" pilihan={[{ k: "nota", t: "Nota" }, { k: "penawaran", t: "Penawaran harga" }]} nilai={jenis} ubah={setJenis} />
        <section className="kartu mt-4 space-y-3 p-4">
          <Kolom label="Alamat usaha (opsional)"><input className="input" maxLength={160} value={isian.alamat} onChange={(e) => ubah({ alamat: e.target.value })} /></Kolom>
          <Kolom label="Pembayaran ke (opsional)" bantuan="Diingat di HP ini untuk nota berikutnya"><input className="input" maxLength={160} value={isian.bayar} placeholder="mis. BCA 1234567890 a.n. Sri Wahyuni" onChange={(e) => ubah({ bayar: e.target.value })} /></Kolom>
          {!profil?.nama_usaha && <Kotak nada="peringatan">Nama usaha belum diisi. Lengkapi di halaman Akun supaya tampil di nota.</Kotak>}
          <Tombol penuh ikon={Printer} onClick={() => window.print()}>Simpan PDF / cetak</Tombol>
          <p className="text-center text-caption text-teks-3">Di HP, pilih &quot;Simpan sebagai PDF&quot; pada pilihan printer.</p>
        </section>
      </div>

      <article className="mt-4 rounded-2xl bg-white p-5 lg:mt-0 lg:p-8 text-sm leading-relaxed text-tinta shadow-lembut print:mt-0 print:rounded-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 border-b-2 border-tinta pb-3">
          <div className="min-w-0 flex-1 basis-52">
            <p className="text-xl leading-tight font-extrabold [overflow-wrap:anywhere]">{usaha}</p>
            {isian.alamat && <p className="text-teks-2 [overflow-wrap:anywhere]">{isian.alamat}</p>}
            {profil?.whatsapp && <p className="text-teks-2">WA {profil.whatsapp}</p>}
          </div>
          <div>
            <h2 className="text-lg">{nota ? "Nota" : "Penawaran harga"}</h2>
            <p className="text-caption text-teks-2 tabular-nums">{nomorNota(p, jenis)}</p>
          </div>
        </header>
        <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
          <dt className="text-teks-2">Kepada</dt><dd className="font-semibold [overflow-wrap:anywhere]">{p.nama}</dd>
          <dt className="text-teks-2">Tanggal</dt><dd>{tglLengkap(hariIni)}</dd>
          <dt className="text-teks-2">Diambil</dt><dd>{tglPanjang(p.ambil_tgl)}{p.ambil_jam ? `, jam ${p.ambil_jam.slice(0, 5)}` : ""}</dd>
          {!nota && <><dt className="text-teks-2">Berlaku</dt><dd>sampai {tglLengkap(berlakuSampai(hariIni, HARI_BERLAKU, p.ambil_tgl))}</dd></>}
        </dl>
        <table className="mt-4 w-full border-collapse">
          <thead><tr className="border-y border-tinta/40 text-left"><th className="py-1.5 font-bold">Barang</th><th className="pl-2 text-right max-[360px]:pl-1 print:pl-2 font-bold">Jumlah</th><th className="pl-2 text-right max-[360px]:pl-1 print:pl-2 font-bold max-[430px]:hidden print:table-cell">Harga</th><th className="pl-2 text-right max-[360px]:pl-1 print:pl-2 font-bold">Subtotal</th></tr></thead>
          <tbody>
            {items.map((i, k) => (
              <tr key={k} className="border-b border-garis align-top">
                <td className="py-1.5 [overflow-wrap:anywhere]">{i.nama}<span className="block text-caption whitespace-nowrap text-teks-2 min-[431px]:hidden print:hidden">@ {rupiah(i.harga)}</span></td>
                <td className="py-1.5 pl-2 text-right max-[360px]:pl-1 print:pl-2 tabular-nums">{angka(i.jumlah)}</td>
                <td className="py-1.5 pl-2 text-right max-[360px]:pl-1 print:pl-2 whitespace-nowrap tabular-nums max-[430px]:hidden print:table-cell">{rupiah(i.harga)}</td>
                <td className="py-1.5 pl-2 text-right max-[360px]:pl-1 print:pl-2 whitespace-nowrap tabular-nums">{rupiah(i.jumlah * i.harga)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 ml-auto max-w-72 space-y-1">
          <p className="flex justify-between gap-3 text-base font-extrabold"><span>Total</span><span className="tabular-nums">{rupiah(p.total)}</span></p>
          {nota && p.dibayar > 0 && <p className="flex justify-between gap-3"><span>Dibayar</span><span className="tabular-nums">{rupiah(p.dibayar)}</span></p>}
          {nota && sisa > 0 && <p className="flex justify-between gap-3 font-bold"><span>Sisa</span><span className="tabular-nums">{rupiah(sisa)}</span></p>}
        </div>
        {nota && <p className="mt-4 inline-block rounded-lg border-2 border-tinta px-3 py-1 font-extrabold tracking-wide">{statusNota(p)}</p>}
        {p.catatan && !["Kasbon", "Utang lama"].includes(p.catatan) && <p className="mt-3"><b>Catatan:</b> {p.catatan}</p>}
        {isian.bayar && (!nota || sisa > 0) && <p className="mt-3 [overflow-wrap:anywhere]"><b>Pembayaran ke:</b> {isian.bayar}</p>}
        <div className="mt-8 grid break-inside-avoid grid-cols-2 gap-6 text-center">
          <div><p>{nota ? "Penerima" : "Disetujui"}</p><div className="h-14" /><p className="border-t border-tinta/40 pt-1">{p.nama}</p></div>
          <div><p>Hormat kami</p><div className="h-14" /><p className="border-t border-tinta/40 pt-1">{profil?.nama || usaha}</p></div>
        </div>
      </article>
      </div>
    </main>
  );
}
