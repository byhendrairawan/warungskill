"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Kotak } from "@/components/dasar";
import { Header } from "@/components/Nav";
import { GagalMuat, Memuat, PerluMasuk } from "@/components/ui";
import { ambilSemua } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { tabelBelumAda } from "@/components/TabJualan";
import { angka, rupiah } from "@/lib/hitung";
import { tglLokal, type Penjualan } from "@/lib/menu";
import { geserBulan, labelBulan, laporan, rentangBulan, type Pengeluaran } from "@/lib/keuangan";
import { BATAS_CICILAN, BUNGA_KUR, angsuran, daftarBulan, kemampuanBayar, rekapKeluar, ringkasBulanan } from "@/lib/laporan-kur";
import { FileText, Printer, Landmark, CheckSquare } from "lucide-react";

type Profil = { pemilik: string; alamat: string; nib: string; mulai: string; jenis: string; hp: string };
const LS = "ws_profil_kur";
const KOSONG: Profil = { pemilik: "", alamat: "", nib: "", mulai: "", jenis: "Produksi & penjualan makanan/minuman rumahan", hp: "" };

const DOKUMEN = [
  "KTP pemilik (dan pasangan bila sudah menikah)",
  "Kartu Keluarga",
  "NIB dari OSS (atau surat keterangan usaha dari kelurahan)",
  "Usaha sudah berjalan minimal 6 bulan",
  "Laporan keuangan ini, dicetak & ditandatangani",
  "Foto tempat usaha & produk",
  "Tidak sedang punya kredit produktif lain (selain KPR/kendaraan/kartu kredit)",
];

export default function LaporanKur() {
  const { user, siap, profil } = useAuth();
  const [n, setN] = useState(6);
  const [tenor, setTenor] = useState(24);
  const [p, setP] = useState<Profil>(KOSONG);
  const [data, setData] = useState<{ jual: Penjualan[]; keluar: Pengeluaran[] } | null>(null);
  const [bulanIni, setBulanIni] = useState(false);
  const [galat, setGalat] = useState("");
  const [ulang, setUlang] = useState(0);
  // Bulan berjalan belum lengkap, jadi bawaannya laporan berhenti di bulan lalu supaya rata-rata tidak turun
  const bulanAkhir = bulanIni ? tglLokal().slice(0, 7) : geserBulan(tglLokal().slice(0, 7), -1);
  const bulan = daftarBulan(bulanAkhir, n);

  useEffect(() => {
    if (!user) return;
    // HP yang dipakai bergantian: identitas usaha akun lain jangan ikut tampil
    try {
      const { uid, ...isi } = JSON.parse(localStorage.getItem(LS) ?? "{}");
      if (!uid || uid === user.id) setP((x) => ({ ...KOSONG, ...isi, pemilik: isi.pemilik || x.pemilik, hp: isi.hp || x.hp, alamat: isi.alamat || x.alamat }));
    } catch {}
  }, [user]);
  useEffect(() => {
    if (profil) setP((x) => ({ ...x, pemilik: x.pemilik || profil.nama || "", hp: x.hp || profil.whatsapp || "", alamat: x.alamat || profil.kota || "" }));
  }, [profil]);
  const ubah = (q: Partial<Profil>) => {
    const baru = { ...p, ...q };
    setP(baru);
    try { localStorage.setItem(LS, JSON.stringify({ ...baru, uid: user?.id })); } catch {}
  };

  useEffect(() => {
    if (!user) return;
    setData(null);
    const awal = rentangBulan(daftarBulan(bulanAkhir, n)[0]).awal, akhir = rentangBulan(bulanAkhir).akhir;
    setGalat("");
    let batal = false;
    // Ambil semua baris (Supabase membatasi 1.000 baris per permintaan) supaya angka laporan ke bank tidak terpotong
    Promise.all([
      ambilSemua<Penjualan>((sb) => sb.from("penjualan").select("*").gte("tanggal", awal).lte("tanggal", akhir).order("tanggal").order("id")),
      ambilSemua<Pengeluaran>((sb) => sb.from("pengeluaran").select("id,tanggal,kategori,keterangan,jumlah").gte("tanggal", awal).lte("tanggal", akhir).order("tanggal").order("id"))
        .catch((e) => {
          if (tabelBelumAda(e)) return [] as Pengeluaran[];
          throw e;
        }),
    ])
      .then(([jual, keluar]) => { if (!batal) setData({ jual, keluar }); })
      .catch((e) => { if (!batal) setGalat(pesanGalat(e, "Gagal memuat data laporan")); });
    return () => { batal = true; };
  }, [user, n, bulanAkhir, ulang]);

  if (siap && !user) return <main><Header judul="Laporan untuk KUR" kembali="/jualan/laporan" /><PerluMasuk pesan="Masuk untuk membuat laporan keuangan siap ajukan KUR" ikon={Landmark} /></main>;

  const b = data ? ringkasBulanan(data.jual, data.keluar, bulan) : [];
  const kb = kemampuanBayar(b, tenor);
  const total = b.reduce((s, x) => ({ omzet: s.omzet + x.omzet, keluar: s.keluar + x.keluar, laba: s.laba + x.laba }), { omzet: 0, keluar: 0, laba: 0 });
  const maks = Math.max(1, ...b.map((x) => x.omzet));
  const r = data ? laporan(data.jual, data.keluar) : null;
  const rekap = data ? rekapKeluar(data.keluar) : [];
  const jumlahRekap = rekap.reduce((s, x) => s + x.jumlah, 0);
  const taksiran = b.filter((x) => x.taksiran);
  const tanpaModal = taksiran.some((x) => x.keluar <= 0);
  const usaha = profil?.nama_usaha || "Usaha saya";
  const hariIni = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const isian = (k: keyof Profil, label: string, ph?: string) => (
    <div>
      <label className="label" htmlFor={`kur-${k}`}>{label}</label>
      <input id={`kur-${k}`} className="input" value={p[k]} placeholder={ph} onChange={(e) => ubah({ [k]: e.target.value.slice(0, 120) } as Partial<Profil>)} />
    </div>
  );

  return (
    <main>
      <div className="print:hidden">
        <Header judul="Laporan untuk KUR" kembali="/jualan/laporan" />
        <p className="-mt-2 mb-4 text-sm text-teks-2">Ringkasan keuangan beberapa bulan dari catatan jualan & pengeluaranmu, rapi untuk dibawa ke bank saat mengajukan KUR.</p>
      </div>

      <div className="dua-kolom lg:grid-rows-[auto_1fr] print:block">
      <div className="lg:col-start-2 print:hidden">
        <section className="kartu space-y-3 p-4">
          <div>
            <p className="label">Periode laporan</p>
            <div className="flex flex-wrap gap-2">{[3, 6, 12].map((x) => <button key={x} className={`chip ${n === x ? "chip-aktif" : ""}`} onClick={() => setN(x)}>{x} bulan</button>)}</div>
            <label className="mt-2 flex min-h-11 items-center gap-2 text-sm text-teks-2"><input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={bulanIni} onChange={(e) => setBulanIni(e.target.checked)} /> Sertakan bulan ini (belum lengkap)</label>
          </div>
          {isian("pemilik", "Nama pemilik")}
          {isian("alamat", "Alamat usaha", "Jalan, kelurahan, kota")}
          <div className="grid grid-cols-2 gap-3">
            {isian("nib", "NIB", "13 digit")}
            {isian("mulai", "Mulai usaha", "mis. Maret 2025")}
          </div>
          {isian("jenis", "Jenis usaha")}
          {isian("hp", "No. HP/WA")}
          <div>
            <p className="label">Rencana tenor pinjaman</p>
            <div className="flex flex-wrap gap-2">{[12, 24, 36].map((x) => <button key={x} className={`chip ${tenor === x ? "chip-aktif" : ""}`} onClick={() => setTenor(x)}>{x} bulan</button>)}</div>
          </div>
        </section>
        {taksiran.length > 0 && (
          <div className="mt-4">
            <Kotak nada="peringatan" role="status" judul={`Pengeluaran ${taksiran.length} bulan belum dicatat`}>
              {tanpaModal ? "Modal menunya juga kosong, jadi laba di laporan ini terlalu tinggi." : "Laporan memakai perkiraan modal bahan, belum termasuk gas, sewa, dan gaji."} Lengkapi dulu di <Link href="/jualan/pengeluaran" className="font-bold underline">Pengeluaran</Link> sebelum dibawa ke bank.
            </Kotak>
          </div>
        )}
        <button className="tombol mt-4 w-full" onClick={() => window.print()} disabled={!data}><Printer size={18} />Simpan PDF / cetak</button>
        <p className="mt-1 text-center text-xs text-teks-3">Di HP: pilih “Simpan sebagai PDF” pada pilihan printer.</p>
      </div>

      <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <h2 className="mt-6 flex items-center gap-2 text-lg font-extrabold print:hidden"><FileText size={20} className="text-brand-700" />Pratinjau laporan</h2>

      {galat ? (
        <div className="mt-4 print:hidden"><GagalMuat pesan={galat} onUlang={() => setUlang((x) => x + 1)} /></div>
      ) : !data ? (
        <Memuat />
      ) : (
        <article className="laporan-cetak mt-2 rounded-2xl bg-white p-4 text-sm sm:p-5 leading-relaxed text-tinta shadow-lembut print:mt-0 print:rounded-none print:p-0 print:shadow-none">
          <header className="border-b-2 border-tinta pb-2 text-center">
            <p className="text-lg font-extrabold uppercase tracking-wide">Laporan Keuangan Usaha</p>
            <p className="font-bold">{usaha}</p>
            <p>Periode {labelBulan(bulan[0])} – {labelBulan(bulan[bulan.length - 1])}</p>
          </header>

          <h3 className="mt-4 font-extrabold">A. Data usaha</h3>
          <table className="mt-1 w-full"><tbody>
            {[["Nama usaha", usaha], ["Pemilik", p.pemilik], ["Jenis usaha", p.jenis], ["Alamat", p.alamat], ["NIB", p.nib], ["Mulai usaha", p.mulai], ["No. HP", p.hp]].map(([k, v]) => (
              <tr key={k}><td className="w-28 py-0.5 align-top text-teks-2">{k}</td><td className="py-0.5 [overflow-wrap:anywhere]">: {v || "-"}</td></tr>
            ))}
          </tbody></table>

          <h3 className="mt-4 font-extrabold">B. Ringkasan</h3>
          <table className="mt-1 w-full"><tbody>
            <tr><td className="py-0.5 text-teks-2">Rata-rata omzet per bulan</td><td className="pl-2 text-right align-top font-bold">{rupiah(kb.omzetRata)}</td></tr>
            <tr><td className="py-0.5 text-teks-2">Rata-rata laba bersih per bulan</td><td className="pl-2 text-right align-top font-bold">{rupiah(kb.labaRata)}</td></tr>
            <tr><td className="py-0.5 text-teks-2">Total omzet {n} bulan</td><td className="pl-2 text-right ">{rupiah(total.omzet)}</td></tr>
            <tr><td className="py-0.5 text-teks-2">Total pengeluaran {n} bulan</td><td className="pl-2 text-right ">{rupiah(total.keluar)}</td></tr>
            <tr><td className="py-0.5 text-teks-2">Total laba bersih {n} bulan</td><td className="pl-2 text-right font-bold ">{rupiah(total.laba)}</td></tr>
            {kb.bulanAktif >= 2 && <tr><td className="py-0.5 text-teks-2">Tren omzet</td><td className="text-right">{kb.tren >= 0 ? "naik" : "turun"} {angka(Math.abs(kb.tren))}%</td></tr>}
          </tbody></table>

          <h3 className="mt-4 font-extrabold">C. Laba rugi per bulan</h3>
          <div role="region" aria-label="Laba rugi per bulan" tabIndex={0} className="mt-1 overflow-x-auto print:overflow-visible"><table className="w-full border-collapse whitespace-nowrap text-caption">
            <thead><tr className="border-y border-tinta/40 text-left"><th className="py-1">Bulan</th><th className="pl-2 text-right">Omzet</th><th className="pl-2 text-right">Pengeluaran</th><th className="pl-2 text-right">Laba bersih</th></tr></thead>
            <tbody>
              {b.map((x) => (
                <tr key={x.bulan} className="border-b border-tinta/10">
                  <td className="py-1 capitalize">{labelBulan(x.bulan)}</td>
                  <td className="pl-2 text-right tabular-nums">{rupiah(x.omzet)}</td>
                  <td className="pl-2 text-right tabular-nums">{rupiah(x.keluar)}{x.taksiran ? "*" : ""}</td>
                  <td className={`text-right font-semibold tabular-nums ${x.laba < 0 ? "text-bahaya" : ""}`}>{rupiah(x.laba)}</td>
                </tr>
              ))}
              <tr className="border-t border-tinta/40 font-bold"><td className="py-1">Jumlah</td><td className="pl-2 text-right">{rupiah(total.omzet)}</td><td className="pl-2 text-right">{rupiah(total.keluar)}</td><td className="pl-2 text-right">{rupiah(total.laba)}</td></tr>
            </tbody>
          </table></div>
          {taksiran.length > 0 && <p className="mt-1 text-caption text-teks-2">* Pengeluaran bulan ini tidak dicatat, jadi diisi perkiraan modal bahan dari porsi yang terjual.</p>}
          <div className="mt-3 flex h-24 items-end gap-1.5" aria-hidden>
            {b.map((x) => (
              <div key={x.bulan} className="flex flex-1 flex-col items-center gap-0.5">
                <div className="flex h-20 w-full items-end justify-center gap-0.5">
                  <div className="w-1/2 rounded-t bg-brand-600 print:bg-[#C94A0A]" style={{ height: `${(x.omzet / maks) * 100}%`, printColorAdjust: "exact" }} />
                  <div className="w-1/2 rounded-t bg-untung print:bg-[#1F7A4D]" style={{ height: `${(Math.max(0, x.laba) / maks) * 100}%`, printColorAdjust: "exact" }} />
                </div>
                <span className="text-caption text-teks-3">{labelBulan(x.bulan).slice(0, 3)}</span>
              </div>
            ))}
          </div>
          <p className="flex gap-3 text-caption text-teks-3"><span className="flex items-center gap-1"><i aria-hidden className="size-2.5 rounded-sm bg-brand-600" style={{ printColorAdjust: "exact" }} />Omzet</span><span className="flex items-center gap-1"><i aria-hidden className="size-2.5 rounded-sm bg-untung" style={{ printColorAdjust: "exact" }} />Laba bersih</span></p>

          {rekap.length > 0 && (
            <>
              <h3 className="mt-4 font-extrabold">D. Rincian pengeluaran</h3>
              <table className="mt-1 w-full"><tbody>
                {rekap.map((x) => <tr key={x.k}><td className="py-0.5 text-teks-2">{x.t}</td><td className="text-right tabular-nums">{rupiah(x.jumlah)}</td><td className="w-14 text-right text-teks-3">{angka((x.jumlah / Math.max(1, jumlahRekap)) * 100)}%</td></tr>)}
              </tbody></table>
            </>
          )}

          {r && r.perMenu.length > 0 && (
            <>
              <h3 className="mt-4 font-extrabold">E. Produk terlaris</h3>
              <table className="mt-1 w-full"><tbody>
                {r.perMenu.slice(0, 5).map((m) => <tr key={m.nama}><td className="py-0.5 align-top [overflow-wrap:anywhere]">{m.nama}</td><td className="pl-2 text-right align-top whitespace-nowrap text-teks-2">{angka(m.qty)} porsi</td><td className="pl-2 text-right align-top whitespace-nowrap tabular-nums">{rupiah(m.omzet)}</td></tr>)}
              </tbody></table>
            </>
          )}

          <h3 className="mt-4 font-extrabold">F. Perkiraan kemampuan bayar</h3>
          {kb.plafon > 0 ? (
            <p className="mt-1">
              Dengan laba bersih rata-rata {rupiah(kb.labaRata)}/bulan, cicilan yang aman maksimal ±{rupiah(kb.cicilanAman)}/bulan ({BATAS_CICILAN * 100}% laba). Untuk KUR bunga {BUNGA_KUR * 100}%/tahun tenor {tenor} bulan, plafon yang wajar diajukan ±<b>{rupiah(kb.plafon)}</b> (angsuran ±{rupiah(angsuran(kb.plafon, BUNGA_KUR, tenor))}/bulan).
            </p>
          ) : (
            <p className="mt-1">Laba bersih belum cukup untuk menanggung cicilan. Perbaiki laba dulu sebelum mengajukan pinjaman.</p>
          )}
          <p className="mt-1 text-caption text-teks-3">Perkiraan pribadi, bukan keputusan bank. Bank menilai sendiri kelayakan dan plafon.</p>

          <div className="mt-6 grid grid-cols-2 gap-4 text-center">
            <div />
            <div>
              <p>{(p.alamat.split(",").pop() || "").trim() || "............"}, {hariIni}</p>
              <p>Pemilik usaha,</p>
              <div className="h-16" />
              <p className="font-bold underline">{p.pemilik || "(....................)"}</p>
            </div>
          </div>
          <p className="mt-4 border-t border-tinta/20 pt-1 text-caption text-teks-2">Disusun dari catatan penjualan & pengeluaran harian di aplikasi WarungSkill. {kb.bulanAktif < n ? `Ada ${n - kb.bulanAktif} bulan tanpa catatan.` : ""}</p>
        </article>
      )}
      </div>

      <section className="mt-6 lg:col-start-2 print:hidden">
        <h2 className="flex items-center gap-2 text-lg font-extrabold"><CheckSquare size={20} className="text-brand-700" />Siapkan juga</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{DOKUMEN.map((d) => <li key={d}>{d}</li>)}</ul>
        <p className="mt-2 text-xs text-teks-3">KUR Mikro: bunga 6% per tahun, plafon sampai Rp100 juta, umumnya tanpa agunan tambahan. Ajukan di BRI, BNI, Mandiri, BSI, atau bank penyalur lain; syarat pasti bisa berbeda per bank.</p>
        {data && kb.bulanAktif < 3 && <p className="mt-2 rounded-xl bg-peringatan-50 px-3 py-2 text-sm text-peringatan ring-1 ring-peringatan/20">Catatan baru {kb.bulanAktif} bulan. Bank biasanya ingin melihat usaha berjalan minimal 6 bulan, jadi rajin <Link href="/jualan" className="font-semibold underline">catat jualan</Link> & <Link href="/jualan/pengeluaran" className="font-semibold underline">pengeluaran</Link> tiap hari.</p>}
      </section>
      </div>
    </main>
  );
}
