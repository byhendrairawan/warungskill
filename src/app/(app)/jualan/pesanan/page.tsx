"use client";
import { useKonfirmasi, useToast } from "@/components/Umpan";
import { AksiJudul, KartuStat, Kosong, Kotak, Lencana, Tombol } from "@/components/dasar";
import Link from "next/link";
import { IkonNotaPesanan, IkonStruk, IkonTopiKoki } from "@/components/ikon";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { GagalMuat, LembarBawah, Memuat, NumInput, PerluMasuk } from "@/components/ui";
import { ambil, ambilSemua, db } from "@/lib/db";
import { BATAS } from "@/lib/batas";
import { pesanGalat } from "@/lib/galat";
import { ingat, simpanIngatan } from "@/lib/ingat";
import { laporGalat } from "@/lib/lapor";
import { angka, rupiah } from "@/lib/hitung";
import { sapaan } from "@/lib/nama";
import { tglLokal, type Menu } from "@/lib/menu";
import { linkWa } from "@/lib/wa";
import { aturJadwal } from "@/lib/pengingat";
import { kirimTransaksi } from "@/lib/antrean";
import {
  JUDUL_KELOMPOK, LABEL_BAYAR, kelompokPesanan, totalPiutang, rekapMasak, salinPesanan, cocokCari, dpSetengah, masihDiurus, sisaBayar, statusBayar, tambahHari, teksKonfirmasi, teksNota, teksPengingat, teksRekap, tglPanjang, totalItem,
  type ItemPesanan, type Kelompok, type Pesanan,
} from "@/lib/pesanan";
import { Plus, Minus, MessageCircle, CheckCircle2, Pencil, Share2, Clock, Wallet, Trash2, Search, RotateCcw, ReceiptText } from "lucide-react";

type Pelanggan = { id: string; nama: string; wa: string | null };

const KOSONG = (): Omit<Pesanan, "id"> => ({ pelanggan_id: null, nama: "", wa: "", ambil_tgl: tambahHari(tglLokal(), 1), ambil_jam: "", items: [], total: 0, dibayar: 0, status: "baru", catatan: "", dicatat: false });

const teksTagih = (p: Pesanan, usaha: string) => `Halo ${sapaan(p.nama)}, terima kasih sudah pesan${usaha ? ` di ${usaha}` : ""} 🙏 Sisa pembayaran pesanan tanggal ${tglPanjang(p.ambil_tgl)}: ${rupiah(sisaBayar(p))}. Boleh ditransfer kapan sempat ya Kak.`;

/** Pesanan selesai yang langsung tampil; sisanya dibuka lewat tombol */
const SELESAI_AWAL = 8;

const NADA_BAYAR = { belum: "bahaya", dp: "peringatan", lunas: "sukses" } as const;

export default function HalamanPesanan() {
  const konfirmasi = useKonfirmasi();
  const toast = useToast();
  const { user, siap, profil } = useAuth();
  const [daftar, setDaftar] = useState<Pesanan[] | null>(() => ingat<Pesanan[]>(user?.id, "pesanan"));
  const [menu, setMenu] = useState<Menu[]>([]);
  const [pelanggan, setPelanggan] = useState<Pelanggan[]>([]);
  const [belumAda, setBelumAda] = useState(false);
  const [galat, setGalat] = useState("");
  const [form, setForm] = useState<(Omit<Pesanan, "id"> & { id?: string }) | null>(null);
  const hariIni = tglLokal();
  const [tglRekap, setTglRekap] = useState(hariIni);
  const [tutupPesanan, setTutupPesanan] = useState<Pesanan | null>(null); // Selesai tapi masih ada sisa: tanya lunas/utang
  const [cari, setCari] = useState("");
  const [semuaSelesai, setSemuaSelesai] = useState(false);
  const sibuk = useRef(new Set<string>()); // pesanan yang sedang diproses (cegah ketuk dobel)

  const muat = useCallback(async () => {
    setGalat("");
    const dari = tambahHari(tglLokal(), -30);
    const rapikan = (p: Pesanan) => ({ ...p, total: Number(p.total), dibayar: Number(p.dibayar), items: Array.isArray(p.items) ? p.items : [] });
    try {
      const [kini, lama] = await Promise.all([
        ambilSemua<Pesanan>((k) => k.from("pesanan").select("*").gte("ambil_tgl", dari).order("ambil_tgl").order("ambil_jam", { nullsFirst: false }).order("created_at").order("id")),
        // Lebih lama dari 30 hari: hanya yang masih perlu diurus, yaitu belum diselesaikan atau belum lunas
        ambilSemua<Pesanan>((k) => k.from("pesanan").select("*").in("status", ["baru", "selesai"]).lt("ambil_tgl", dari).order("ambil_tgl").order("id")).catch((e) => {
          laporGalat(e, "pesanan:lama");
          return [];
        }),
      ]);
      setDaftar([...lama.map(rapikan).filter((p) => p.ambil_tgl < dari && masihDiurus(p)), ...kini.map(rapikan)]);
    } catch (e) {
      if (tabelBelumAda(e as { code?: string })) return setBelumAda(true);
      return setGalat(pesanGalat(e, "Gagal memuat pesanan"));
    }
    ambil((s) => s.from("menu").select("*").order("urutan").order("created_at")).then((m) => setMenu((m as Menu[]) ?? [])).catch((e) => laporGalat(e, "pesanan:menu"));
    ambilSemua<Pelanggan>((s) => s.from("pelanggan").select("id,nama,wa").order("nama").order("id"))
      .then(setPelanggan)
      .catch(() => {}); // tabel pelanggan opsional
  }, []);

  useEffect(() => {
    if (user) muat();
  }, [user, muat]);
  useEffect(() => {
    if (daftar) simpanIngatan(user?.id, "pesanan", daftar);
  }, [daftar, user]);

  // Dibuka dari halaman Pelanggan ("Buat pesanan"): formulir langsung terisi nama & nomornya
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("pelanggan");
    const p = id && pelanggan.find((x) => x.id === id);
    if (!p) return;
    window.history.replaceState(window.history.state, "", window.location.pathname);
    setForm({ ...KOSONG(), pelanggan_id: p.id, nama: p.nama, wa: p.wa });
  }, [pelanggan]);

  // Pengingat di HP: sore sebelum hari ambil & pagi hari ambil
  useEffect(() => {
    if (!daftar) return;
    const perTgl = new Map<string, Pesanan[]>();
    daftar.filter((p) => p.status === "baru" && p.ambil_tgl >= hariIni).forEach((p) => perTgl.set(p.ambil_tgl, [...(perTgl.get(p.ambil_tgl) ?? []), p]));
    const jadwal = [...perTgl.entries()].flatMap(([tgl, ps]) => {
      const total = rekapMasak(ps, tgl).map((r) => `${r.nama} ${r.jumlah}`).join(", ");
      const [y, m, d] = tgl.split("-").map(Number);
      return [
        { id: `po-${tgl}-h1`, waktu: new Date(y, m - 1, d - 1, 18, 0).getTime(), judul: `Besok ${ps.length} pesanan diambil`, isi: `Siapkan bahan: ${total}`.slice(0, 180), url: "/jualan/pesanan" },
        { id: `po-${tgl}-h0`, waktu: new Date(y, m - 1, d, 7, 0).getTime(), judul: `Hari ini ${ps.length} pesanan diambil`, isi: ps.map((p) => `${p.nama}${p.ambil_jam ? ` (${p.ambil_jam})` : ""}`).join(", ").slice(0, 180), url: "/jualan/pesanan" },
      ];
    });
    aturJadwal("po-", jadwal);
  }, [daftar, hariIni]);

  const kelompok = useMemo(() => {
    const g: Record<Kelompok, Pesanan[]> = { terlambat: [], "hari-ini": [], besok: [], "belum-lunas": [], nanti: [], selesai: [] };
    (daftar ?? []).filter((p) => !cari.trim() || cocokCari(p, cari)).forEach((p) => g[kelompokPesanan(p, hariIni)].push(p));
    g.selesai.reverse();
    return g;
  }, [daftar, hariIni, cari]);
  const rekap = useMemo(() => rekapMasak((daftar ?? []).filter((p) => p.status === "baru"), tglRekap), [daftar, tglRekap]);

  const judul = <Header judul="Pesanan PO" kanan={<AksiJudul utama ikon={Plus} onClick={() => setForm(KOSONG())}>Baru</AksiJudul>} />;
  if (siap && !user) return <main><Header judul="Pesanan PO" /><TabJualan /><PerluMasuk pesan="Masuk untuk mencatat pesanan PO" ikon={IkonNotaPesanan} manfaat={["DP & pelunasan tercatat rapi", "Rekap masak otomatis per tanggal", "Kirim pengingat ambil ke pelanggan lewat WA"]} /></main>;
  if (belumAda) return <main><Header judul="Pesanan PO" /><TabJualan /><div className="kartu p-5"><p className="font-semibold">Fitur ini sedang disiapkan</p><p className="mt-1 text-sm text-teks-2">Coba lagi beberapa saat lagi.</p></div></main>;
  if (galat && !daftar) return <main><Header judul="Pesanan PO" /><TabJualan /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!daftar) return <main><Header judul="Pesanan PO" /><TabJualan /><Memuat /></main>;

  const ubah = async (p: Pesanan, perubahan: Partial<Pesanan>, pesan: string) => {
    const { error } = await db()
      .then((sb) => sb.from("pesanan").update({ ...perubahan, updated_at: new Date().toISOString() }).eq("id", p.id))
      .catch((e: unknown) => ({ error: e }));
    if (error) return toast(pesanGalat(error), { jenis: "galat" });
    setDaftar((d) => d!.map((x) => (x.id === p.id ? { ...x, ...perubahan } : x)));
    toast(pesan);
  };

  /** Pelunasan. Syarat "dibayar masih sama" mencegah pembayaran di HP lain tertimpa. */
  const bayar = async (p: Pesanan, dari: number, jadi: number) => {
    try {
      const { data, error } = await (await db()).from("pesanan").update({ dibayar: jadi, updated_at: new Date().toISOString() }).eq("id", p.id).eq("dibayar", dari).select("id");
      if (error) throw error;
      if (!data?.length) {
        muat();
        toast("Pembayaran pesanan ini baru diubah dari perangkat lain. Angkanya dimuat ulang.", { jenis: "info" });
        return false;
      }
      setDaftar((d) => d!.map((x) => (x.id === p.id ? { ...x, dibayar: jadi } : x)));
      return true;
    } catch (e) {
      toast(pesanGalat(e), { jenis: "galat" });
      return false;
    }
  };
  const lunasi = async (p: Pesanan) => {
    if (sibuk.current.has(p.id)) return;
    sibuk.current.add(p.id);
    const ok = await bayar(p, p.dibayar, p.total);
    sibuk.current.delete(p.id);
    if (ok) toast(`${rupiah(sisaBayar(p))} dari ${p.nama} diterima, lunas`, { aksi: { label: "Urungkan", jalankan: () => bayar(p, p.total, p.dibayar) } });
  };

  /** Selesai: tandai selesai & masukkan ke catatan jualan hari ini (sekali saja) */
  const selesai = async (p: Pesanan, lunasSekarang = false) => {
    if (sibuk.current.has(p.id)) return; // ketuk dobel tidak boleh mencatat jualan dua kali
    sibuk.current.add(p.id);
    try {
      const sb = await db();
      // Tandai "dicatat" dulu, dengan syarat belum pernah dicatat: kalau HP lain / ketukan lain sudah
      // mencatatnya, baris tidak berubah dan jualan tidak ditambahkan lagi.
      const { data: kunci, error: eKunci } = await sb.from("pesanan").update({ status: "selesai", dicatat: true, ...(lunasSekarang ? { dibayar: p.total } : {}), updated_at: new Date().toISOString() }).eq("id", p.id).eq("dicatat", false).select("id");
      if (eKunci) throw eKunci;
      if (kunci?.length) {
        const items = p.items.filter((i) => i.jumlah > 0).map((i) => ({ ...i, menu_id: i.menu_id && (!menu.length || menu.some((m) => m.id === i.menu_id)) ? i.menu_id : null }));
        try {
          // Id transaksi = id pesanan, jadi kiriman ulang tidak mencatat jualan dua kali
          if (items.length) await kirimTransaksi(sb, { id: p.id, tanggal: tglLokal(), waktu: new Date().toISOString(), items, metode: "pesanan", diterima: null });
        } catch (e) {
          // Gagal mencatat jualan: kembalikan tanda supaya bisa dicoba lagi
          await sb.from("pesanan").update({ status: p.status, dicatat: false, dibayar: p.dibayar }).eq("id", p.id);
          throw e;
        }
      } else {
        const { error } = await sb.from("pesanan").update({ status: "selesai", ...(lunasSekarang ? { dibayar: p.total } : {}), updated_at: new Date().toISOString() }).eq("id", p.id);
        if (error) throw error;
      }
      const sisa = lunasSekarang ? 0 : sisaBayar(p);
      setDaftar((d) => d!.map((x) => (x.id === p.id ? { ...x, status: "selesai", dicatat: true, ...(lunasSekarang ? { dibayar: p.total } : {}) } : x)));
      toast(sisa > 0 ? `Pesanan ${p.nama} selesai. Sisa ${rupiah(sisa)} dicatat sebagai belum lunas.` : `Pesanan ${p.nama} selesai dan masuk catatan jualan hari ini`);
    } catch (e) {
      toast(pesanGalat(e), { jenis: "galat" });
    } finally {
      sibuk.current.delete(p.id);
    }
  };

  const hapus = async (p: Pesanan) => {
    if (!(await konfirmasi({ judul: `Hapus pesanan ${p.nama}?`, isi: p.dicatat ? "Jualannya sudah masuk catatan dan tidak ikut terhapus. Kurangi lewat Rekap harian bila perlu." : undefined, aksi: "Hapus", bahaya: true }))) return;
    const { error } = await db()
      .then((sb) => sb.from("pesanan").delete().eq("id", p.id))
      .catch((e: unknown) => ({ error: e }));
    if (error) return toast(pesanGalat(error, "Gagal menghapus"), { jenis: "galat" });
    setDaftar((d) => d!.filter((x) => x.id !== p.id));
    setForm(null);
    toast(`Pesanan ${p.nama} dihapus`);
  };

  const batalkan = async (p: Pesanan) => {
    if (!(await konfirmasi({ judul: `Batalkan pesanan ${p.nama}?`, isi: p.dibayar > 0 ? `Pesanan ini sudah dibayar ${rupiah(p.dibayar)}. Ingat mengembalikan uangnya bila perlu.` : undefined, aksi: "Batalkan pesanan", bahaya: true }))) return;
    setForm(null);
    ubah(p, { status: "batal" }, `Pesanan ${p.nama} dibatalkan`);
  };

  const urutTgl = Array.from({ length: 7 }, (_, i) => tambahHari(hariIni, i));
  const aktif = daftar.filter((p) => p.status === "baru");
  const piutang = totalPiutang(daftar);

  return (
    <main>
      {judul}
      <TabJualan />
      {galat && <div className="mb-3"><Kotak nada="peringatan" role="status">{galat} Yang tampil adalah data terakhir yang dimuat.</Kotak></div>}

      <section className="grid grid-cols-3 gap-2">
        <KartuStat label="Aktif" nilai={aktif.length} />
        <KartuStat label="Diambil hari ini" nilai={aktif.filter((p) => p.ambil_tgl === hariIni).length} />
        <KartuStat label="Belum dibayar" nilai={rupiah(piutang)} nada={piutang > 0 ? "bahaya" : undefined} />
      </section>

      <div className="mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-6">
      <section aria-labelledby="judul-rekap" className="kartu p-4 lg:sticky lg:top-6 lg:order-2">
        <div className="flex items-center justify-between">
          <h2 id="judul-rekap" className="flex items-center gap-2 font-extrabold"><IkonTopiKoki size={18} className="text-brand-700" />Rekap masak</h2>
          {rekap.length > 0 && <a href={linkWa("", teksRekap(rekap, tglRekap))} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-1 text-sm font-bold text-brand-700"><Share2 size={16} />Kirim</a>}
        </div>
        <div className="gulir-x -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 pb-1">
          {urutTgl.map((t, i) => (
            <button key={t} type="button" aria-pressed={tglRekap === t} onClick={() => setTglRekap(t)} className={`chip shrink-0 text-caption ${tglRekap === t ? "chip-aktif" : "text-teks-2"}`}>
              {i === 0 ? "Hari ini" : i === 1 ? "Besok" : new Date(t + "T00:00").toLocaleDateString("id-ID", { weekday: "short", day: "numeric" })}
            </button>
          ))}
        </div>
        {rekap.length === 0 ? (
          <p className="mt-2 text-sm text-teks-2">Tidak ada pesanan untuk {tglPanjang(tglRekap)}.</p>
        ) : (
          <ul className="mt-2 divide-y divide-garis">
            {rekap.map((r) => (
              <li key={r.nama} className="flex items-baseline justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 flex-1 font-semibold">{r.nama}</span>
                <span className="shrink-0 text-right"><b className="text-base">{angka(r.jumlah)}</b> <span className="text-caption text-teks-3">dari {r.pesanan} pesanan</span></span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-4 min-w-0 lg:mt-0">
        {daftar.length === 0 ? (
          <Kosong ikon={IkonNotaPesanan} judul="Belum ada pesanan" teks="Catat pesanan PO dari WhatsApp di sini: tanggal ambil, DP, dan isinya. Rekap masak dibuat otomatis." aksi={<Tombol ikon={Plus} onClick={() => setForm(KOSONG())}>Catat pesanan pertama</Tombol>} />
        ) : (
          <>
            {(daftar.length > 4 || cari) && (
              <label className="relative block">
                <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-teks-3" />
                <input type="search" aria-label="Cari pesanan" className="input rounded-full pl-10" placeholder="Cari nama, menu, atau nomor" value={cari} onChange={(e) => setCari(e.target.value)} />
              </label>
            )}
            {(Object.keys(kelompok) as Kelompok[]).filter((k) => kelompok[k].length).map((k, urutan) => {
              const isi = k === "selesai" && !semuaSelesai && !cari ? kelompok[k].slice(0, SELESAI_AWAL) : kelompok[k];
              return (
                <section key={k} aria-label={JUDUL_KELOMPOK[k]} className={urutan || daftar.length > 4 || cari ? "mt-5" : ""}>
                  <h2 className={`text-base font-extrabold ${k === "terlambat" ? "text-bahaya" : ""}`}>{JUDUL_KELOMPOK[k]} <span className="text-sm font-semibold text-teks-3">({kelompok[k].length})</span></h2>
                  <ul className="mt-2 space-y-2">
                    {isi.map((p) => <KartuPesanan key={p.id} p={p} usaha={profil?.nama_usaha ?? ""} buka={() => setForm(p)} lagi={() => setForm(salinPesanan(p, menu, tambahHari(hariIni, 1)))} lunas={() => lunasi(p)} selesai={() => (sisaBayar(p) > 0 ? setTutupPesanan(p) : selesai(p))} />)}
                  </ul>
                  {isi.length < kelompok[k].length && <Tombol varian="hantu" ukuran="sm" penuh className="mt-2" onClick={() => setSemuaSelesai(true)}>Tampilkan {kelompok[k].length - isi.length} pesanan lagi</Tombol>}
                </section>
              );
            })}
            {cari && Object.values(kelompok).every((x) => !x.length) && (
              <p className="mt-4 text-center text-sm text-teks-2">Tidak ada pesanan yang cocok dengan &quot;{cari}&quot;. <button type="button" className="min-h-11 font-bold text-brand-700 underline" onClick={() => setCari("")}>Hapus pencarian</button></p>
            )}
          </>
        )}
      </div>
      </div>

      <LembarBawah buka={!!tutupPesanan} tutup={() => setTutupPesanan(null)} judul={`Pesanan ${tutupPesanan?.nama ?? ""} sudah lunas?`}>
        {tutupPesanan && (
          <div className="mt-1 space-y-3">
            <p className="text-sm text-teks-2">Masih ada sisa <b className="text-tinta">{rupiah(sisaBayar(tutupPesanan))}</b> dari total {rupiah(tutupPesanan.total)}.</p>
            <Tombol penuh ikon={Wallet} onClick={() => { const p = tutupPesanan; setTutupPesanan(null); selesai(p, true); }}>Sudah lunas, selesaikan</Tombol>
            <Tombol penuh varian="kedua" onClick={() => { const p = tutupPesanan; setTutupPesanan(null); selesai(p); }}>Belum, catat sebagai belum lunas</Tombol>
            <p className="text-caption text-teks-3">Pesanan yang belum lunas tetap muncul di &quot;Sudah diambil, belum lunas&quot; dan dihitung di Belum dibayar sampai pelunasan diterima.</p>
          </div>
        )}
      </LembarBawah>

      <LembarBawah buka={!!form} tutup={() => setForm(null)} judul={form?.id ? "Ubah pesanan" : form?.items.length ? `Pesan lagi: ${form.nama}` : "Pesanan baru"}>
        {form && (
          <FormPesanan
            key={form.id ?? "baru"}
            awal={form}
            batalkan={form.id && form.status === "baru" ? () => batalkan(form as Pesanan) : undefined}
            menu={menu}
            pelanggan={pelanggan}
            hapus={form.id ? () => hapus(form as Pesanan) : undefined}
            selesai={(p, baru) => {
              setDaftar((d) => (baru ? [...d!, p] : d!.map((x) => (x.id === p.id ? p : x))).sort((a, b) => a.ambil_tgl.localeCompare(b.ambil_tgl) || (a.ambil_jam ?? "").localeCompare(b.ambil_jam ?? "")));
              setForm(null);
              toast(baru ? (p.wa ? `Pesanan ${p.nama} tersimpan. Kirim konfirmasi lewat tombol WA di kartunya.` : `Pesanan ${p.nama} tersimpan`) : "Perubahan tersimpan");
            }}
            pelangganBaru={(x) => setPelanggan((d) => [...d, x])}
          />
        )}
      </LembarBawah>
      <p className="mt-6 text-center text-caption text-teks-3">Pesanan selesai otomatis masuk <Link href="/jualan" className="font-bold underline">catatan jualan</Link> hari itu.</p>
    </main>
  );
}

/** Tombol di kaki kartu: ikon di atas, tulisan di bawah, lebarnya sama rata di semua kartu */
const KELAS_AKSI = "flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-caption font-bold text-teks-2 active:bg-kertas";

function KartuPesanan({ p, usaha, buka, lagi, lunas, selesai }: { p: Pesanan; usaha: string; buka: () => void; lagi: () => void; lunas: () => void; selesai: () => void }) {
  const sb = statusBayar(p);
  const sisa = sisaBayar(p);
  const aktif = p.status === "baru";
  const belumLunas = p.status === "selesai" && sisa > 0;
  const dekat = p.ambil_tgl <= tambahHari(tglLokal(), 1); // diambil besok atau lebih awal: ingatkan, bukan konfirmasi
  return (
    <li className={`kartu p-3.5 ${aktif || belumLunas ? "" : "bg-white/60 text-teks-2 shadow-none ring-1 ring-garis"}`}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 font-bold leading-snug">{p.nama}</p>
          <p className="flex items-center gap-1 text-caption text-teks-2"><Clock size={12} aria-hidden className="shrink-0" /><span className="min-w-0">{tglPanjang(p.ambil_tgl)}{p.ambil_jam ? `, ${p.ambil_jam}` : ""}{p.status === "batal" ? " · batal" : ""}</span></p>
        </div>
        <Lencana nada={NADA_BAYAR[sb]}>{LABEL_BAYAR[sb]}</Lencana>
        <button type="button" onClick={buka} aria-label={`Ubah pesanan ${p.nama}`} className="-mt-1.5 -mr-1.5 grid size-11 place-items-center rounded-full text-teks-3 active:bg-kertas"><Pencil size={16} /></button>
      </div>
      <p className="mt-1.5 text-sm">{p.items.filter((i) => i.jumlah > 0).map((i) => `${i.nama} ×${angka(i.jumlah)}`).join(", ") || "-"}</p>
      {p.catatan && <p className="mt-1 text-caption text-teks-2">Catatan: {p.catatan}</p>}
      <p className="mt-1.5 text-sm">Total <b>{rupiah(p.total)}</b>{sb !== "lunas" && sb !== "belum" ? ` · DP ${rupiah(p.dibayar)}` : ""}{sisa > 0 && (aktif || belumLunas) ? <span className="font-semibold text-bahaya"> · sisa {rupiah(sisa)}</span> : ""}</p>
      <div className="-mx-3.5 mt-3 -mb-3.5 flex divide-x divide-garis overflow-hidden rounded-b-[inherit] border-t border-garis">
        {(aktif || belumLunas) && p.wa && (
          <a href={linkWa(p.wa, belumLunas ? teksTagih(p, usaha) : dekat ? teksPengingat(p, usaha) : teksKonfirmasi(p, usaha))} target="_blank" rel="noreferrer" className={KELAS_AKSI} aria-label={`${belumLunas ? "Tagih" : dekat ? "Ingatkan" : "Konfirmasi"} ${p.nama} lewat WhatsApp`}><MessageCircle size={18} aria-hidden />{belumLunas ? "Tagih" : dekat ? "Ingatkan" : "Konfirmasi"}</a>
        )}
        {!aktif && !belumLunas && <button type="button" onClick={lagi} className={KELAS_AKSI}><RotateCcw size={18} aria-hidden />Pesan lagi</button>}
        {p.status !== "batal" && <Link href={`/jualan/pesanan/nota?id=${p.id}`} className={KELAS_AKSI}><IkonStruk size={18} aria-hidden />Nota</Link>}
        {p.status === "selesai" && !belumLunas && p.wa && <a href={linkWa(p.wa, teksNota(p, usaha))} target="_blank" rel="noreferrer" className={KELAS_AKSI}><ReceiptText size={18} aria-hidden />Kirim nota</a>}
        {sisa > 0 && (aktif || belumLunas) && <button type="button" onClick={lunas} aria-label={`Lunas: terima pelunasan ${p.nama}`} className={KELAS_AKSI}><Wallet size={18} aria-hidden />Lunas</button>}
        {aktif && <button type="button" onClick={selesai} className={`${KELAS_AKSI} bg-sukses text-white active:bg-sukses/90`}><CheckCircle2 size={18} aria-hidden />Selesai</button>}
      </div>
    </li>
  );
}

function FormPesanan({ awal, menu, pelanggan, selesai, hapus, batalkan, pelangganBaru }: {
  awal: Omit<Pesanan, "id"> & { id?: string };
  menu: Menu[];
  pelanggan: Pelanggan[];
  selesai: (p: Pesanan, baru: boolean) => void;
  hapus?: () => void;
  batalkan?: () => void;
  pelangganBaru: (p: Pelanggan) => void;
}) {
  const [f, setF] = useState({ ...awal, wa: awal.wa ?? "", ambil_jam: awal.ambil_jam ?? "", catatan: awal.catatan ?? "" });
  const [lain, setLain] = useState({ nama: "", harga: 0 });
  const [proses, setProses] = useState(false);
  const [err, setErr] = useState("");
  const total = totalItem(f.items);
  // Pilihan "DP 50%" / "Lunas" ikut berubah bila isi pesanan ditambah sesudahnya
  const [caraBayar, setCaraBayar] = useState<"dp" | "lunas" | null>(null);
  const dibayar = caraBayar === "lunas" ? total : caraBayar === "dp" ? dpSetengah(total) : f.dibayar;
  const [cariMenu, setCariMenu] = useState("");
  const kataMenu = cariMenu.trim().toLowerCase();
  // Yang sudah dipilih tetap terlihat walau tidak cocok dengan pencarian
  const menuTampil = kataMenu ? menu.filter((m) => m.nama.toLowerCase().includes(kataMenu) || f.items.some((i) => i.menu_id === m.id)) : menu;
  // Item bebas, dan menu yang sudah dihapus dari daftar menu: tetap dihitung di total, jadi harus terlihat dan bisa dibuang
  const itemLain = f.items.filter((i) => !i.menu_id || !menu.some((m) => m.id === i.menu_id));
  const jumlahDari = (id: string) => f.items.find((i) => i.menu_id === id)?.jumlah ?? 0;
  const aturMenu = (m: Menu, n: number) => {
    const ada = f.items.some((i) => i.menu_id === m.id);
    const items: ItemPesanan[] = ada
      ? f.items.map((i) => (i.menu_id === m.id ? { ...i, jumlah: Math.max(0, n) } : i)).filter((i) => i.jumlah > 0 || i.menu_id !== m.id)
      : [...f.items, { menu_id: m.id, nama: m.nama, jumlah: Math.max(0, n), harga: Number(m.harga), modal: Number(m.modal) }];
    setF({ ...f, items: items.filter((i) => i.jumlah > 0) });
  };
  const pilihPelanggan = (nama: string) => {
    const p = pelanggan.find((x) => x.nama.toLowerCase() === nama.trim().toLowerCase());
    // Nomor yang terisi otomatis dari pelanggan sebelumnya jangan terbawa ke nama lain
    const lama = pelanggan.find((x) => x.id === f.pelanggan_id);
    const ketikan = lama?.wa && lama.wa === f.wa ? "" : f.wa;
    setF({ ...f, nama, pelanggan_id: p?.id ?? null, wa: p?.wa || ketikan });
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proses) return;
    setErr("");
    if (!f.nama.trim()) return setErr("Isi nama pemesan.");
    if (!f.items.length) return setErr("Pilih minimal satu menu.");
    if (!f.ambil_tgl) return setErr("Isi tanggal ambil.");
    setProses(true);
    try {
      const sb = await db();
      let pelanggan_id = f.pelanggan_id;
      // Pemesan baru otomatis masuk daftar pelanggan (bila fitur pelanggan sudah aktif)
      if (!pelanggan_id) {
        const { data, error } = await sb.from("pelanggan").insert({ nama: f.nama.trim().slice(0, 80), wa: f.wa.replace(/[^\d+]/g, "") || null }).select("id,nama,wa").single();
        if (!error && data) {
          pelanggan_id = data.id;
          setF((x) => ({ ...x, pelanggan_id: data.id })); // bila simpan pesanan gagal, coba lagi tidak membuat pelanggan dobel
          pelangganBaru(data as Pelanggan);
        }
      }
      const row = {
        pelanggan_id, nama: f.nama.trim(), wa: f.wa.replace(/[^\d+]/g, "") || null, ambil_tgl: f.ambil_tgl, ambil_jam: f.ambil_jam || null,
        items: f.items, total, dibayar: Math.min(Math.max(0, dibayar), total), catatan: f.catatan.trim() || null, updated_at: new Date().toISOString(),
      };
      if (f.id) {
        const { error } = await sb.from("pesanan").update(row).eq("id", f.id);
        if (error) throw error;
        selesai({ ...(f as Pesanan), ...row }, false);
      } else {
        const { data, error } = await sb.from("pesanan").insert({ ...row, status: "baru" }).select("*").single();
        if (error) throw error;
        selesai({ ...(data as Pesanan), total: Number(data.total), dibayar: Number(data.dibayar) }, true);
      }
    } catch (e) {
      setErr(pesanGalat(e));
    } finally {
      setProses(false);
    }
  };

  return (
    <form onSubmit={simpan} className="mt-2 space-y-3">
      <datalist id="daftar-pelanggan">{pelanggan.map((p) => <option key={p.id} value={p.nama} />)}</datalist>
      <div className="grid grid-cols-[1.3fr_1fr] gap-2">
        <div><label htmlFor="po-nama" className="label">Nama pemesan</label><input id="po-nama" list="daftar-pelanggan" className="input" maxLength={BATAS.pesanan.nama} value={f.nama} onChange={(e) => pilihPelanggan(e.target.value)} autoComplete="off" /></div>
        <div><label htmlFor="po-wa" className="label">WhatsApp</label><input id="po-wa" className="input" inputMode="tel" maxLength={BATAS.pesanan.wa} value={f.wa} placeholder="0812…" onChange={(e) => setF({ ...f, wa: e.target.value })} /></div>
      </div>
      <div className="grid grid-cols-[1.3fr_1fr] gap-2">
        <div><label htmlFor="po-tgl" className="label">Tanggal ambil</label><input id="po-tgl" type="date" className="input" value={f.ambil_tgl} onChange={(e) => setF({ ...f, ambil_tgl: e.target.value })} /></div>
        <div><label htmlFor="po-jam" className="label">Jam (opsional)</label><input id="po-jam" type="time" className="input" value={f.ambil_jam} onChange={(e) => setF({ ...f, ambil_jam: e.target.value })} /></div>
      </div>

      <div>
        <p className="label">Isi pesanan</p>
        {menu.length === 0 && <p className="text-caption text-teks-2">Belum ada menu jualan. <Link href="/jualan/menu" className="font-bold underline">Tambah menu</Link> atau tulis item di bawah.</p>}
        {menu.length > 8 && (
          <label className="relative mb-2 block">
            <span className="sr-only">Cari menu</span>
            <Search size={16} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-teks-3" />
            <input type="search" className="input rounded-full py-2 pl-9 text-sm" placeholder="Cari menu" value={cariMenu} onChange={(e) => setCariMenu(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} />
          </label>
        )}
        {kataMenu && menuTampil.length === 0 && <p className="mb-2 text-sm text-teks-2">Tidak ada menu bernama &quot;{cariMenu}&quot;.</p>}
        <ul className="space-y-1.5">
          {menuTampil.map((m) => {
            const n = jumlahDari(m.id);
            return (
              <li key={m.id} className={`flex items-center gap-2 rounded-2xl px-3 py-1.5 ${n ? "bg-brand-50" : "bg-white"}`}>
                <span className="min-w-0 flex-1 text-sm"><span className="line-clamp-2 font-semibold leading-snug">{m.nama}</span><span className="text-caption text-teks-3">{rupiah(m.harga)}</span></span>
                <button type="button" aria-label={`Kurangi ${m.nama}`} onClick={() => aturMenu(m, n - 1)} className="grid size-11 place-items-center rounded-full bg-kertas"><Minus size={15} /></button>
                <NumInput label={`Jumlah ${m.nama}`} desimal={false} className="h-10 w-14 rounded-xl border border-garis bg-white text-center font-extrabold" value={n} placeholder="0" onChange={(x) => aturMenu(m, Math.round(x))} />
                <button type="button" aria-label={`Tambah ${m.nama}`} onClick={() => aturMenu(m, n + 1)} className="grid size-11 place-items-center rounded-full bg-brand-600 text-white"><Plus size={15} /></button>
              </li>
            );
          })}
          {itemLain.map((i, k) => (
            <li key={`lain-${k}`} className="flex items-center gap-2 rounded-2xl bg-brand-50 px-3 py-2 text-sm">
              <span className="min-w-0 flex-1"><span className="font-semibold">{i.nama} ×{i.jumlah}</span>{i.menu_id && menu.length > 0 && <span className="block text-caption text-teks-2">Sudah tidak ada di menu</span>}</span><span>{rupiah(i.harga * i.jumlah)}</span>
              <button type="button" aria-label={`Hapus ${i.nama}`} onClick={() => setF({ ...f, items: f.items.filter((x) => x !== i) })} className="grid size-11 place-items-center rounded-full text-teks-3 hover:bg-bahaya-50 hover:text-bahaya"><Trash2 size={15} /></button>
            </li>
          ))}
        </ul>
        <div className="mt-2 grid grid-cols-[1fr_6.5rem_auto] gap-2">
          <input aria-label="Item lain" className="input py-2 text-sm" placeholder="Item lain / ongkir" value={lain.nama} onChange={(e) => setLain({ ...lain, nama: e.target.value })} />
          <NumInput label="Harga item lain" desimal={false} className="input py-2 text-sm" placeholder="Harga" value={lain.harga} onChange={(n) => setLain({ ...lain, harga: n })} />
          <button type="button" aria-label="Tambah item lain" disabled={!lain.nama.trim() || lain.harga <= 0} onClick={() => { setF({ ...f, items: [...f.items, { menu_id: null, nama: lain.nama.trim().slice(0, 80), jumlah: 1, harga: lain.harga, modal: /ongkir|antar|kirim/i.test(lain.nama) ? lain.harga : 0 }] }); setLain({ nama: "", harga: 0 }); }} className="grid size-11 place-items-center rounded-full bg-white text-brand-700 ring-1 ring-garis disabled:opacity-40"><Plus size={18} /></button>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-3 ring-1 ring-garis">
        <div className="flex items-baseline justify-between"><span className="text-sm">Total</span><b className="text-xl">{rupiah(total)}</b></div>
        <p className="label mt-2">Sudah dibayar</p>
        <div className="flex flex-wrap gap-1.5">
          {([["Belum", null, 0], ["DP 50%", "dp", dpSetengah(total)], ["Lunas", "lunas", total]] as const).map(([t, cara, v]) => {
            const aktif = total > 0 ? dibayar === v : cara === null && !dibayar;
            return <button key={t} type="button" disabled={total <= 0} aria-pressed={aktif} onClick={() => { setCaraBayar(cara); setF({ ...f, dibayar: v }); }} className={`chip text-caption disabled:opacity-50 ${aktif ? "chip-aktif" : "text-teks-2"}`}>{t}</button>;
          })}
          <NumInput label="Jumlah dibayar" desimal={false} className="input w-32 py-2 text-sm" value={dibayar} placeholder="Rp lain" onChange={(n) => { setCaraBayar(null); setF({ ...f, dibayar: n }); }} />
        </div>
        {total <= 0 && <p className="mt-1 text-caption text-teks-3">Pilih isi pesanan dulu.</p>}
        {total > 0 && dibayar > total && <p role="status" className="mt-1 text-caption font-semibold text-peringatan">Lebih {rupiah(dibayar - total)} dari total. Yang dicatat {rupiah(total)}.</p>}
        {dibayar > 0 && dibayar < total && <p className="mt-1 text-caption text-teks-2">Sisa ditagih saat ambil: <b>{rupiah(total - dibayar)}</b></p>}
      </div>
      <div><label htmlFor="po-catatan" className="label">Catatan (opsional)</label><input id="po-catatan" className="input" maxLength={BATAS.pesanan.catatan} value={f.catatan} placeholder="mis. tidak pedas, diantar" onChange={(e) => setF({ ...f, catatan: e.target.value })} /></div>
      {err && <Kotak nada="bahaya">{err}</Kotak>}
      <Tombol type="submit" penuh memuat={proses}>{proses ? "Menyimpan..." : f.id ? "Simpan perubahan" : "Simpan pesanan"}</Tombol>
      {hapus && (
        <div className="flex justify-between">
          {batalkan && <button type="button" onClick={batalkan} className="min-h-11 text-sm font-bold text-teks-2">Batalkan pesanan</button>}
          <span className="ml-auto"><Tombol varian="bahaya" ukuran="sm" ikon={Trash2} onClick={hapus}>Hapus pesanan</Tombol></span>
        </div>
      )}
    </form>
  );
}
