"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronRight, MessageCircle, Plus, Search } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { AksiJudul, Kolom, Kosong, Kotak, KartuStat, RupiahInput, Tombol, kelasTombol } from "@/components/dasar";
import { IkonBukuKasbon } from "@/components/ikon";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { GagalMuat, LembarBawah, Memuat, PerluMasuk } from "@/components/ui";
import { useToast } from "@/components/Umpan";
import { BATAS } from "@/lib/batas";
import { idBaru } from "@/lib/antrean";
import { ambilSemua, db } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { angka, rupiah } from "@/lib/hitung";
import { ingat, simpanIngatan } from "@/lib/ingat";
import { bagiBayar, kelompokKasbon, teksTagihKasbon, teksTerimaBayar, teksUmur, umurHari, type OrangKasbon } from "@/lib/kasbon";
import { tglLokal } from "@/lib/menu";
import { hurufDepan } from "@/lib/nama";
import { sisaBayar, tglPanjang, type Pesanan } from "@/lib/pesanan";
import { linkWa, nomorWa } from "@/lib/wa";

/** Ditandai peringatan setelah sekian hari */
const HARI_TAGIH = 14;

export default function HalamanKasbon() {
  const { user, siap, profil } = useAuth();
  const toast = useToast();
  const [daftar, setDaftar] = useState<Pesanan[] | null>(() => ingat<Pesanan[]>(user?.id, "kasbon"));
  const [galat, setGalat] = useState("");
  const [belumAda, setBelumAda] = useState(false);
  const [cari, setCari] = useState("");
  const [pilih, setPilih] = useState<string | null>(null);
  const [tambah, setTambah] = useState(false);
  const hariIni = tglLokal();
  const usaha = profil?.nama_usaha ?? "";

  const muat = useCallback(async () => {
    setGalat("");
    try {
      const d = await ambilSemua<Pesanan>((sb) => sb.from("pesanan").select("*").eq("status", "selesai").order("ambil_tgl", { ascending: false }).order("id"));
      setDaftar(d.map((p) => ({ ...p, total: Number(p.total), dibayar: Number(p.dibayar), items: Array.isArray(p.items) ? p.items : [] })).filter((p) => sisaBayar(p) > 0));
    } catch (e) {
      if (tabelBelumAda(e as { code?: string })) return setBelumAda(true);
      setGalat(pesanGalat(e, "Gagal memuat kasbon"));
    }
  }, []);
  useEffect(() => {
    if (user) muat();
  }, [user, muat]);
  useEffect(() => {
    if (daftar) simpanIngatan(user?.id, "kasbon", daftar);
  }, [daftar, user]);

  const orang = useMemo(() => kelompokKasbon(daftar ?? []), [daftar]);
  const total = orang.reduce((s, o) => s + o.sisa, 0);
  const lama = orang.filter((o) => umurHari(o.tertua, hariIni) >= HARI_TAGIH).length;
  const tampil = orang.filter((o) => !cari.trim() || o.nama.toLowerCase().includes(cari.trim().toLowerCase()));
  const terpilih = orang.find((o) => o.kunci === pilih) ?? null;

  if (siap && !user) return <main><Header judul="Kasbon" /><TabJualan /><PerluMasuk pesan="Masuk untuk membuka buku kasbon" ikon={IkonBukuKasbon} manfaat={["Tahu siapa berutang berapa", "Bayar sebagian langsung terhitung", "Kirim pengingat lewat WhatsApp"]} /></main>;
  if (belumAda) return <main><Header judul="Kasbon" /><TabJualan /><div className="kartu p-5"><p className="font-semibold">Fitur ini sedang disiapkan</p><p className="mt-1 text-sm text-teks-2">Coba lagi beberapa saat lagi.</p></div></main>;
  if (galat && !daftar) return <main><Header judul="Kasbon" /><TabJualan /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!daftar) return <main><Header judul="Kasbon" /><TabJualan /><Memuat /></main>;

  return (
    <main>
      <Header judul="Kasbon" kanan={<AksiJudul utama ikon={Plus} onClick={() => setTambah(true)}>Utang lama</AksiJudul>} />
      <TabJualan />
      {galat && <div className="mb-3"><Kotak nada="peringatan" role="status">{galat} Yang tampil adalah data terakhir yang dimuat.</Kotak></div>}
      {orang.length === 0 ? (
        <Kosong ikon={IkonBukuKasbon} judul="Tidak ada kasbon" teks={<>Di Kasir cepat, buka pilihan cara bayar lalu tekan &quot;Bayar nanti&quot;. Pesanan yang sudah diambil tapi belum lunas juga masuk ke sini.</>} aksi={<Tombol href="/jualan">Buka kasir</Tombol>} />
      ) : (
        <div className="dua-kolom">
          <section className="kolom-kanan grid grid-cols-[1.5fr_1fr] gap-2">
            <KartuStat label="Belum dibayar" nilai={rupiah(total)} nada="bahaya" />
            <KartuStat label={`Lewat ${HARI_TAGIH} hari`} nilai={`${angka(lama)} orang`} />
          </section>
          <div>
          {orang.length > 6 && (
            <label className="relative mt-4 block">
              <span className="sr-only">Cari nama</span>
              <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-teks-3" />
              <input type="search" className="input rounded-full pl-10" placeholder="Cari nama" value={cari} onChange={(e) => setCari(e.target.value)} />
            </label>
          )}
          <ul className="kartu mt-4 divide-y divide-garis overflow-hidden">
            {tampil.map((o) => {
              const umur = umurHari(o.tertua, hariIni);
              return (
                <li key={o.kunci}>
                  <button type="button" onClick={() => setPilih(o.kunci)} className="flex min-h-16 w-full items-center gap-3 px-4 py-2.5 text-left active:bg-kertas">
                    <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-100 font-extrabold text-brand-700">{hurufDepan(o.nama)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 font-bold leading-snug">{o.nama}</span>
                      <span className={`block text-caption ${umur >= HARI_TAGIH ? "font-semibold text-peringatan" : "text-teks-2"}`}>{angka(o.catatan.length)} catatan, terlama {teksUmur(umur)}</span>
                    </span>
                    <span className="shrink-0 font-extrabold tabular-nums">{rupiah(o.sisa)}</span>
                    <ChevronRight size={18} aria-hidden className="shrink-0 text-teks-3" />
                  </button>
                </li>
              );
            })}
            {tampil.length === 0 && <li className="p-4 text-center text-sm text-teks-2">Tidak ada nama yang cocok.</li>}
          </ul>
          <p className="mt-3 text-caption text-teks-3">Uang masuk sudah dihitung di hari barang diambil. Pelunasan tidak dihitung dua kali di laporan.</p>
          </div>
        </div>
      )}

      <LembarBawah buka={!!terpilih} tutup={() => setPilih(null)} judul={terpilih?.nama ?? "Kasbon"}>
        {terpilih && (
          <Rincian
            key={terpilih.kunci}
            o={terpilih}
            usaha={usaha}
            muatUlang={muat}
            terbayar={(jadi, uang) => {
              const sisa = terpilih.sisa - uang;
              setDaftar((d) => d!.map((p) => (jadi.has(p.id) ? { ...p, dibayar: jadi.get(p.id)! } : p)).filter((p) => sisaBayar(p) > 0));
              if (sisa <= 0) setPilih(null);
              const { nama, wa } = terpilih;
              toast(sisa > 0 ? `${rupiah(uang)} diterima, sisa ${rupiah(sisa)}` : `Kasbon ${nama} lunas`, nomorWa(wa) ? { aksi: { label: "Kabari", jalankan: () => window.open(linkWa(wa, teksTerimaBayar(nama, uang, sisa, usaha)), "_blank") } } : undefined);
            }}
          />
        )}
      </LembarBawah>
      <LembarBawah buka={tambah} tutup={() => setTambah(false)} judul="Catat utang lama">
        {tambah && <FormUtangLama selesai={(p) => { setDaftar((d) => [...(d ?? []), p]); setTambah(false); toast(`Utang ${p.nama} dicatat`); }} />}
      </LembarBawah>
    </main>
  );
}

function Rincian({ o, usaha, terbayar, muatUlang }: { o: OrangKasbon; usaha: string; terbayar: (jadi: Map<string, number>, uang: number) => void; muatUlang: () => void }) {
  const [uang, setUang] = useState(0);
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState("");
  const terima = async (n: number) => {
    if (proses) return;
    const { ubah, lebih } = bagiBayar(o.catatan, n);
    if (!ubah.length) return setGalat("Isi jumlah yang dibayar.");
    if (lebih > 0) return setGalat(`Utangnya hanya ${rupiah(o.sisa)}. Kembalikan ${rupiah(lebih)}.`);
    setProses(true);
    setGalat("");
    const jadi = new Map<string, number>();
    let masuk = 0;
    try {
      const sb = await db();
      for (const u of ubah) {
        // Syarat "dibayar masih sama" mencegah pembayaran dihitung dobel bila HP lain sudah mencatatnya
        const { data, error } = await sb.from("pesanan").update({ dibayar: u.jadi, updated_at: new Date().toISOString() }).eq("id", u.id).eq("dibayar", u.dari).select("id");
        if (error) throw error;
        if (!data?.length) throw new Error("berubah");
        jadi.set(u.id, u.jadi);
        masuk += u.jadi - u.dari;
      }
      setUang(0);
    } catch (e) {
      const berubah = (e as Error)?.message === "berubah";
      setGalat(`${berubah ? "Catatan ini baru diubah dari perangkat lain. Angkanya dimuat ulang." : pesanGalat(e, "Gagal menyimpan pembayaran")}${masuk ? ` Yang sudah tersimpan: ${rupiah(masuk)}.` : ""}`);
      if (berubah) muatUlang();
    } finally {
      setProses(false);
      if (masuk > 0) terbayar(jadi, masuk);
    }
  };
  return (
    <div className="mt-1 space-y-4">
      <div>
        <p className="text-sm text-teks-2">Belum dibayar</p>
        <p className="text-angka-besar font-extrabold text-bahaya tabular-nums">{rupiah(o.sisa)}</p>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); terima(uang); }} className="space-y-3">
        <Kolom label="Uang diterima" bantuan={o.catatan.length > 1 ? "Mengurangi catatan yang paling lama dulu" : undefined}><RupiahInput value={uang} onChange={setUang} /></Kolom>
        {galat && <Kotak nada="bahaya">{galat}</Kotak>}
        <div className="flex gap-2">
          <Tombol varian="kedua" className="flex-1" disabled={proses} onClick={() => terima(o.sisa)}>Bayar lunas</Tombol>
          <Tombol type="submit" className="flex-1" memuat={proses} disabled={!(uang > 0)}>Terima</Tombol>
        </div>
      </form>
      {nomorWa(o.wa) && <a href={linkWa(o.wa, teksTagihKasbon(o, usaha))} target="_blank" rel="noreferrer" className={kelasTombol({ varian: "hantu", penuh: true })}><MessageCircle size={18} aria-hidden />Ingatkan lewat WhatsApp</a>}
      <section>
        <h3 className="font-extrabold">Rincian</h3>
        <ul className="mt-1 divide-y divide-garis">
          {o.catatan.map((p) => (
            <li key={p.id} className="py-2.5 text-sm">
              <span className="flex items-baseline justify-between gap-3"><span className="font-semibold">{tglPanjang(p.ambil_tgl)}</span><b className="shrink-0 tabular-nums">{rupiah(sisaBayar(p))}</b></span>
              <span className="block text-caption text-teks-2">{p.items.filter((i) => i.jumlah > 0).map((i) => `${i.nama} ×${angka(i.jumlah)}`).join(", ")}{p.dibayar > 0 ? `. Sudah dibayar ${rupiah(p.dibayar)} dari ${rupiah(p.total)}` : ""}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Pindahan dari buku tulis: hanya utangnya, tidak menambah catatan jualan */
function FormUtangLama({ selesai }: { selesai: (p: Pesanan) => void }) {
  const [idCalon] = useState(idBaru); // tetap sama saat dicoba ulang, jadi utangnya tidak tercatat dua kali
  const [f, setF] = useState({ nama: "", wa: "", jumlah: 0, tgl: tglLokal() });
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);
  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proses) return;
    if (!f.nama.trim()) return setGalat("Isi nama yang berutang.");
    if (!(f.jumlah > 0)) return setGalat("Isi jumlah utangnya.");
    setProses(true);
    setGalat("");
    try {
      const sb = await db();
      const nama = f.nama.trim();
      const wa = f.wa.replace(/[^\d+]/g, "") || null;
      // Nama yang sudah ada di daftar pelanggan disambungkan, supaya tidak muncul sebagai dua orang.
      // Kalau ada dua orang bernama sama, jangan menebak.
      const { data: ada } = await sb.from("pelanggan").select("id,nama,wa").ilike("nama", nama.replace(/[\\%_]/g, "\\$&")).limit(2);
      const kenal = ada?.length === 1 ? (ada[0] as { id: string; wa: string | null }) : undefined;
      const { data, error } = await sb
        .from("pesanan")
        .upsert({ id: idCalon, pelanggan_id: kenal?.id ?? null, nama, wa: wa ?? kenal?.wa ?? null, ambil_tgl: f.tgl, ambil_jam: null, items: [{ menu_id: null, nama: "Utang lama", jumlah: 1, harga: f.jumlah, modal: 0 }], total: f.jumlah, dibayar: 0, status: "selesai", catatan: "Utang lama", dicatat: true })
        .select("*")
        .single();
      if (error) throw error;
      selesai({ ...(data as Pesanan), total: Number(data.total), dibayar: Number(data.dibayar) });
    } catch (e) {
      setGalat(pesanGalat(e));
      setProses(false);
    }
  };
  return (
    <form onSubmit={simpan} className="mt-1 space-y-3">
      <p className="text-sm text-teks-2">Untuk memindahkan catatan dari buku tulis. Tidak menambah jualan di laporan.</p>
      <Kolom label="Nama"><input className="input" autoComplete="off" maxLength={BATAS.pesanan.nama} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></Kolom>
      <Kolom label="WhatsApp (opsional)"><input className="input" inputMode="tel" maxLength={BATAS.pesanan.wa} placeholder="0812…" value={f.wa} onChange={(e) => setF({ ...f, wa: e.target.value })} /></Kolom>
      <div className="grid gap-3 min-[400px]:grid-cols-2">
        <Kolom label="Jumlah utang"><RupiahInput value={f.jumlah} onChange={(n) => setF({ ...f, jumlah: n })} /></Kolom>
        <Kolom label="Sejak tanggal"><input type="date" className="input" max={tglLokal()} value={f.tgl} onChange={(e) => e.target.value && setF({ ...f, tgl: e.target.value })} /></Kolom>
      </div>
      {galat && <Kotak nada="bahaya">{galat}</Kotak>}
      <Tombol type="submit" penuh memuat={proses}>{proses ? "Menyimpan..." : "Simpan"}</Tombol>
    </form>
  );
}
