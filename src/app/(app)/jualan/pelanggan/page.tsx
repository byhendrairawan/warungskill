"use client";
import { useKonfirmasi, useToast } from "@/components/Umpan";
import { AksiJudul, KartuStat, Kosong, Kotak, Lencana, Tombol, kelasTombol } from "@/components/dasar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { TabJualan, tabelBelumAda } from "@/components/TabJualan";
import { GagalMuat, LembarBawah, Memuat, PerluMasuk } from "@/components/ui";
import { idBaru } from "@/lib/antrean";
import { ambil, ambilSemua, db } from "@/lib/db";
import { BATAS } from "@/lib/batas";
import { pesanGalat } from "@/lib/galat";
import { angka, rupiah } from "@/lib/hitung";
import { ingat, simpanIngatan } from "@/lib/ingat";
import { laporGalat } from "@/lib/lapor";
import { tglLokal } from "@/lib/menu";
import { HARI_LAMA, lamaTidakPesan, menuKesukaan, ringkasBelanja, type Pelanggan, type Statistik } from "@/lib/pelanggan";
import { LABEL_BAYAR, statusBayar, type Pesanan } from "@/lib/pesanan";
import { hurufDepan, sapaan } from "@/lib/nama";
import { cocokNomor, isiTemplat, linkWa, nomorWa } from "@/lib/wa";
import { Plus, Search, MessageCircle, Pencil, Check, ChevronRight, ClipboardList, Trash2 } from "lucide-react";
import { IkonLangganan, IkonToa } from "@/components/ikon";

const TEMPLAT_KANGEN = { t: "Lama tidak pesan", isi: "Halo Kak {nama}, sudah lama tidak pesan nih. Minggu ini kami buka pesanan lagi, mau dibuatkan seperti biasa?" };
const TEMPLAT = [
  { t: "Menu baru", isi: "Halo Kak {nama}, ada menu baru nih di dapur kami. Mau coba? Bisa pesan untuk besok, balas di sini aja ya 🙏" },
  { t: "Promo", isi: "Halo Kak {nama}, buat langganan ada diskon 10% untuk pesanan minggu ini. Balas \"MAU\" kalau mau lihat menunya ya." },
  { t: "Buka PO", isi: "Halo Kak {nama}, PO untuk hari Sabtu sudah dibuka. Mau pesan apa, Kak?" },
  { t: "Terima kasih", isi: "Terima kasih Kak {nama} sudah langganan 🙏 Kalau sempat, boleh kirim ulasan singkat ya, Kak." },
  TEMPLAT_KANGEN,
];

/** Baris yang langsung tampil; sisanya dibuka bertahap supaya daftar ribuan nama tetap ringan */
const PER_LAYAR = 60;

export default function HalamanPelanggan() {
  const toast = useToast();
  const { user, siap } = useAuth();
  const [daftar, setDaftar] = useState<Pelanggan[] | null>(() => ingat<Pelanggan[]>(user?.id, "pelanggan"));
  const [stat, setStat] = useState<Record<string, Statistik>>(() => ingat<Record<string, Statistik>>(user?.id, "pelanggan:stat") ?? {});
  const [belumAda, setBelumAda] = useState(false);
  const [galat, setGalat] = useState("");
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Pelanggan> | null>(null);
  const [promo, setPromo] = useState(false);
  const [detail, setDetail] = useState<Pelanggan | null>(null);
  const [lama, setLama] = useState(false); // hanya yang lama tidak pesan
  const [batasTampil, setBatasTampil] = useState(PER_LAYAR);

  const muat = useCallback(async () => {
    setGalat("");
    try {
      const [orang, ps] = await Promise.all([
        ambilSemua<Pelanggan>((k) => k.from("pelanggan").select("*").order("nama").order("id")),
        // Riwayat belanja dari pesanan PO: pelengkap, daftar tetap tampil bila gagal
        ambilSemua<{ pelanggan_id: string; total: number; ambil_tgl: string; catatan: string | null }>((k) => k.from("pesanan").select("pelanggan_id,total,ambil_tgl,catatan").not("pelanggan_id", "is", null).neq("status", "batal").order("id")).catch((e) => {
          laporGalat(e, "pelanggan:pesanan");
          return null;
        }),
      ]);
      setDaftar(orang);
      if (ps) setStat(ringkasBelanja(ps));
    } catch (e) {
      if (tabelBelumAda(e as { code?: string })) return setBelumAda(true);
      setGalat(pesanGalat(e, "Gagal memuat pelanggan"));
    }
  }, []);
  useEffect(() => {
    if (user) muat();
  }, [user, muat]);
  useEffect(() => {
    if (!daftar) return;
    simpanIngatan(user?.id, "pelanggan", daftar);
    simpanIngatan(user?.id, "pelanggan:stat", stat);
  }, [daftar, stat, user]);

  // Dari halaman Cari: /jualan/pelanggan?lihat=<id> langsung membuka orangnya, sekali saja
  const sudahLihat = useRef(false);
  useEffect(() => {
    if (!daftar || sudahLihat.current) return;
    const id = new URLSearchParams(window.location.search).get("lihat");
    const p = id && daftar.find((x) => x.id === id);
    if (!p) return;
    sudahLihat.current = true;
    setDetail(p);
  }, [daftar]);

  const semuaTag = useMemo(() => [...new Set((daftar ?? []).map((p) => p.tag?.trim()).filter(Boolean) as string[])].sort(), [daftar]);
  const hariIni = tglLokal();
  const jumlahLama = (daftar ?? []).filter((p) => lamaTidakPesan(stat[p.id], hariIni)).length;
  const tampil = (daftar ?? []).filter((p) => (!tag || p.tag === tag) && (!lama || lamaTidakPesan(stat[p.id], hariIni)) && (!q.trim() || p.nama.toLowerCase().includes(q.trim().toLowerCase()) || cocokNomor(q, p.wa)));

  if (siap && !user) return <main><Header judul="Pelanggan" /><TabJualan /><PerluMasuk pesan="Masuk untuk menyimpan daftar pelanggan" ikon={IkonLangganan} manfaat={["Nomor WA pelanggan rapi di satu tempat", "Kirim promo personal sekali ketuk", "Tahu siapa pelanggan paling setia"]} /></main>;
  if (belumAda) return <main><Header judul="Pelanggan" /><TabJualan /><div className="kartu p-5"><p className="font-semibold">Fitur ini sedang disiapkan</p><p className="mt-1 text-sm text-teks-2">Coba lagi beberapa saat lagi.</p></div></main>;
  if (galat && !daftar) return <main><Header judul="Pelanggan" /><TabJualan /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!daftar) return <main><Header judul="Pelanggan" /><TabJualan /><Memuat /></main>;

  const adaWa = tampil.filter((p) => nomorWa(p.wa));
  const setia = daftar.filter((p) => stat[p.id]).sort((a, b) => stat[b.id].total - stat[a.id].total).slice(0, 3);

  return (
    <main>
      <Header judul="Pelanggan" kanan={<AksiJudul utama ikon={Plus} onClick={() => setForm({})}>Tambah</AksiJudul>} />
      <TabJualan />

      <div className={setia.length > 0 ? "lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start lg:gap-6" : ""}>
      <div className="lg:sticky lg:top-6 lg:order-2">
      {daftar.length > 0 && (
        <button type="button" onClick={() => setPromo(true)} className="flex w-full items-center gap-3 rounded-2xl bg-brand-900 p-4 text-left text-white active:scale-[.99]">
          <IkonToa size={22} className="shrink-0 text-kunyit-400" aria-hidden />
          <span className="flex-1"><span className="block font-extrabold">Kirim promo lewat WA</span><span className="block text-caption text-white/80">Ke {adaWa.length} pelanggan, nama terisi otomatis{lama ? " yang lama tidak pesan" : tag ? ` bertanda "${tag}"` : ""}</span></span>
        </button>
      )}

      {setia.length > 0 && (
        <section className="mt-4">
          <h2 className="text-base font-extrabold">Paling setia</h2>
          <ul className="gulir-x -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:px-0">
            {setia.map((p) => (
              <li key={p.id} className="w-44 shrink-0 lg:w-full">
                <button type="button" onClick={() => setDetail(p)} className="kartu kartu-tekan w-full p-3 text-left">
                  <span className="block truncate font-bold">{p.nama}</span>
                  <span className="block text-caption text-teks-2">{stat[p.id].n} pesanan · {rupiah(stat[p.id].total)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      </div>

      <div className="min-w-0">
      <label className={`relative mt-4 block ${setia.length > 0 ? "lg:mt-0" : ""}`}>
        <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-teks-3" />
        <span className="sr-only">Cari pelanggan</span>
        <input type="search" className="input rounded-full pl-10" placeholder="Cari nama atau nomor" value={q} onChange={(e) => { setQ(e.target.value); setBatasTampil(PER_LAYAR); }} />
      </label>
      {(semuaTag.length > 0 || jumlahLama > 0) && (
        <div className="gulir-x -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 pb-1">
          <button type="button" aria-pressed={!tag && !lama} onClick={() => { setTag(null); setLama(false); }} className={`chip shrink-0 text-caption ${!tag && !lama ? "chip-aktif" : "text-teks-2"}`}>Semua ({daftar.length})</button>
          {jumlahLama > 0 && <button type="button" aria-pressed={lama} onClick={() => { setLama(!lama); setTag(null); }} className={`chip shrink-0 text-caption ${lama ? "chip-aktif" : "text-teks-2"}`}>Lama tidak pesan ({jumlahLama})</button>}
          {semuaTag.map((t) => <button key={t} type="button" aria-pressed={tag === t} onClick={() => { setTag(t); setLama(false); }} className={`chip shrink-0 text-caption ${tag === t ? "chip-aktif" : "text-teks-2"}`}><span className="max-w-56 truncate">{t}</span></button>)}
        </div>
      )}

      {daftar.length === 0 ? (
        <div className="mt-4"><Kosong ikon={IkonLangganan} judul="Belum ada pelanggan" teks="Pemesan dari menu Pesanan PO otomatis masuk ke sini. Kamu juga bisa menambah sendiri." aksi={<Tombol ikon={Plus} onClick={() => setForm({})}>Tambah pelanggan</Tombol>} /></div>
      ) : (
        <ul className="kartu mt-3 divide-y divide-garis overflow-hidden">
          {tampil.slice(0, batasTampil).map((p) => (
            <li key={p.id} className="flex items-center gap-1 pr-2">
              <button type="button" onClick={() => setDetail(p)} aria-label={`Lihat ${p.nama}`} className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left active:bg-kertas">
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-100 font-extrabold text-brand-700">{hurufDepan(p.nama)}</span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-semibold leading-snug"><span className="line-clamp-2 min-w-0">{p.nama}</span>{p.tag && <Lencana><span className="truncate">{p.tag}</span></Lencana>}</span>
                <span className="line-clamp-2 text-caption text-teks-2">{stat[p.id] ? `${stat[p.id].n} pesanan · terakhir ${new Date(stat[p.id].terakhir + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" })}` : p.wa || "Tanpa nomor"}{p.catatan ? ` · ${p.catatan}` : ""}</span>
              </span>
              {!nomorWa(p.wa) && <ChevronRight size={18} aria-hidden className="shrink-0 text-teks-3" />}
              </button>
              {nomorWa(p.wa) && <a href={linkWa(p.wa, `Halo ${sapaan(p.nama)} 👋`)} target="_blank" rel="noreferrer" aria-label={`Chat ${p.nama} di WhatsApp`} className="grid size-11 place-items-center rounded-full bg-sukses-50 text-sukses"><MessageCircle size={18} /></a>}
            </li>
          ))}
          {tampil.length === 0 && <li className="p-4 text-center text-sm text-teks-2">Tidak ada pelanggan yang cocok. <button type="button" className="min-h-11 font-bold text-brand-700 underline" onClick={() => { setQ(""); setTag(null); setLama(false); }}>Tampilkan semua</button></li>}
        </ul>
      )}
      {tampil.length > batasTampil && <Tombol varian="kedua" penuh className="mt-3" onClick={() => setBatasTampil((n) => n + PER_LAYAR)}>Tampilkan lagi <span className="font-semibold text-teks-3">({angka(tampil.length - batasTampil)} lainnya)</span></Tombol>}
      </div>
      </div>

      <LembarBawah buka={!!detail} tutup={() => setDetail(null)} judul={detail?.nama ?? "Pelanggan"}>
        {detail && <DetailPelanggan key={detail.id} p={detail} s={stat[detail.id]} hariIni={hariIni} ubah={() => { setForm(detail); setDetail(null); }} />}
      </LembarBawah>

      <LembarBawah buka={!!form} tutup={() => setForm(null)} judul={form?.id ? "Ubah pelanggan" : "Tambah pelanggan"}>
        {form && <FormPelanggan key={form.id ?? "baru"} awal={form} semuaTag={semuaTag} selesai={(p, hapus) => { toast(hapus ? `${p.nama} dihapus` : `${p.nama} tersimpan`); setDaftar((d) => (hapus ? d!.filter((x) => x.id !== p.id) : d!.some((x) => x.id === p.id) ? d!.map((x) => (x.id === p.id ? p : x)) : [...d!, p].sort((a, b) => a.nama.localeCompare(b.nama)))); setForm(null); }} />}
      </LembarBawah>

      <LembarBawah buka={promo} tutup={() => setPromo(false)} judul="Kirim promo lewat WA">
        {promo && <KirimPromo penerima={adaWa} awal={lama ? TEMPLAT_KANGEN.isi : TEMPLAT[0].isi} />}
      </LembarBawah>
    </main>
  );
}

/** Ringkasan satu pelanggan: berapa kali pesan, menu kesukaan, dan pesanan terakhirnya */
function DetailPelanggan({ p, s, hariIni, ubah }: { p: Pelanggan; s?: Statistik; hariIni: string; ubah: () => void }) {
  const [riwayat, setRiwayat] = useState<Pesanan[] | null>(null);
  const [galat, setGalat] = useState("");
  useEffect(() => {
    let batal = false;
    ambil((sb) => sb.from("pesanan").select("id,ambil_tgl,items,total,dibayar,status").eq("pelanggan_id", p.id).order("ambil_tgl", { ascending: false }).limit(20))
      .then((d) => !batal && setRiwayat((d as Pesanan[] | null) ?? []))
      .catch((e) => !batal && setGalat(pesanGalat(e, "Gagal memuat riwayat pesanan")));
    return () => {
      batal = true;
    };
  }, [p.id]);
  const suka = menuKesukaan(riwayat ?? []);
  return (
    <div className="mt-1 space-y-4">
      <p className="text-sm text-teks-2">{[p.wa || "Tanpa nomor WA", p.tag, p.catatan].filter(Boolean).join(" · ")}</p>
      <div className="grid grid-cols-3 gap-2">
        <KartuStat label="Pesanan" nilai={s?.n ?? 0} />
        <KartuStat label="Total belanja" nilai={rupiah(s?.total ?? 0)} />
        <KartuStat label="Rata-rata" nilai={rupiah(s ? s.total / s.n : 0)} />
      </div>
      {lamaTidakPesan(s, hariIni) && <Kotak nada="peringatan" role="status">Sudah lebih dari {HARI_LAMA} hari tidak pesan.</Kotak>}
      <div className="flex gap-2">
        <Tombol href={`/jualan/pesanan?pelanggan=${p.id}`} ikon={ClipboardList} className="flex-1">Buat pesanan</Tombol>
        {nomorWa(p.wa) && <a href={linkWa(p.wa, lamaTidakPesan(s, hariIni) ? isiTemplat(TEMPLAT_KANGEN.isi, p.nama) : `Halo ${sapaan(p.nama)} 👋`)} target="_blank" rel="noreferrer" className={kelasTombol({ varian: "kedua" })}><MessageCircle size={18} aria-hidden />Chat</a>}
      </div>
      {suka.length > 0 && <p className="text-sm">Paling sering dipesan: <b>{suka.map((x) => `${x.nama} (${angka(x.jumlah)})`).join(", ")}</b></p>}
      <section>
        <h3 className="font-extrabold">Riwayat pesanan</h3>
        {galat ? <div className="mt-2"><Kotak nada="bahaya">{galat}</Kotak></div> : !riwayat ? <div className="mt-2"><Memuat /></div> : riwayat.length === 0 ? (
          <p className="mt-1 text-sm text-teks-2">Belum ada pesanan PO atas nama ini.</p>
        ) : (
          <ul className="mt-1 divide-y divide-garis">
            {riwayat.map((x) => {
              const b = statusBayar({ total: Number(x.total), dibayar: Number(x.dibayar) });
              return (
                <li key={x.id} className="py-2.5 text-sm">
                  <span className="flex items-baseline justify-between gap-3"><span className="font-semibold">{new Date(x.ambil_tgl + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span><b>{rupiah(Number(x.total))}</b></span>
                  <span className="block text-caption text-teks-2">{(x.items ?? []).filter((i) => i.jumlah > 0).map((i) => `${i.nama} ×${angka(i.jumlah)}`).join(", ")} · {x.status === "batal" ? "batal" : LABEL_BAYAR[b].toLowerCase()}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <Tombol varian="hantu" penuh ikon={Pencil} onClick={ubah}>Ubah data pelanggan</Tombol>
    </div>
  );
}

function FormPelanggan({ awal, semuaTag, selesai }: { awal: Partial<Pelanggan>; semuaTag: string[]; selesai: (p: Pelanggan, hapus?: boolean) => void }) {
  const konfirmasi = useKonfirmasi();
  const [idCalon] = useState(idBaru); // tetap sama saat dicoba ulang, jadi tidak tersimpan dua kali
  const [f, setF] = useState({ nama: awal.nama ?? "", wa: awal.wa ?? "", catatan: awal.catatan ?? "", tag: awal.tag ?? "" });
  const [err, setErr] = useState("");
  const [proses, setProses] = useState(false);
  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proses) return;
    if (!f.nama.trim()) return setErr("Isi nama pelanggan.");
    setProses(true);
    const row = { nama: f.nama.trim(), wa: f.wa.replace(/[^\d+]/g, "") || null, catatan: f.catatan.trim() || null, tag: f.tag.trim() || null };
    try {
      const sb = await db();
      const { data, error } = awal.id ? await sb.from("pelanggan").update(row).eq("id", awal.id).select("*").single() : await sb.from("pelanggan").upsert({ ...row, id: idCalon }).select("*").single();
      if (error) throw error;
      selesai(data as Pelanggan);
    } catch (e) {
      setErr(pesanGalat(e));
    } finally {
      setProses(false);
    }
  };
  return (
    <form onSubmit={simpan} className="mt-2 space-y-3">
      <div><label htmlFor="pl-nama" className="label">Nama</label><input id="pl-nama" className="input" maxLength={BATAS.pelanggan.nama} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></div>
      <div><label htmlFor="pl-wa" className="label">Nomor WhatsApp</label><input id="pl-wa" className="input" inputMode="tel" maxLength={BATAS.pelanggan.wa} placeholder="0812…" value={f.wa} onChange={(e) => setF({ ...f, wa: e.target.value })} /></div>
      <div>
        <label htmlFor="pl-tag" className="label">Kelompok (opsional)</label>
        <input id="pl-tag" list="daftar-tag" className="input" maxLength={BATAS.pelanggan.tag} placeholder="mis. Langganan, Kantor, Reseller" value={f.tag} onChange={(e) => setF({ ...f, tag: e.target.value })} />
        <datalist id="daftar-tag">{["Langganan", "Reseller", "Kantor", "Tetangga", ...semuaTag].filter((v, i, a) => a.indexOf(v) === i).map((t) => <option key={t} value={t} />)}</datalist>
      </div>
      <div><label htmlFor="pl-catatan" className="label">Catatan (opsional)</label><input id="pl-catatan" className="input" maxLength={BATAS.pelanggan.catatan} placeholder="mis. suka pedas, alamat" value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} /></div>
      {err && <Kotak nada="bahaya">{err}</Kotak>}
      <Tombol type="submit" penuh memuat={proses}>{proses ? "Menyimpan..." : "Simpan"}</Tombol>
      {awal.id && (
        <Tombol varian="bahaya" ukuran="sm" penuh ikon={Trash2} onClick={async () => {
          if (!(await konfirmasi({ judul: `Hapus ${awal.nama}?`, isi: "Riwayat pesanannya tetap tersimpan.", aksi: "Hapus", bahaya: true }))) return;
          const { error } = await db().then((sb) => sb.from("pelanggan").delete().eq("id", awal.id!)).catch((e: unknown) => ({ error: e }));
          if (error) return setErr(pesanGalat(error, "Gagal menghapus"));
          selesai(awal as Pelanggan, true);
        }}>Hapus pelanggan</Tombol>
      )}
    </form>
  );
}

/** WhatsApp tidak mengizinkan kirim massal otomatis dari app biasa, jadi pesan dikirim satu per satu dengan sekali ketuk. */
function KirimPromo({ penerima, awal }: { penerima: Pelanggan[]; awal: string }) {
  const [teks, setTeks] = useState(awal);
  const [terkirim, setTerkirim] = useState<Set<string>>(new Set());
  const berikut = penerima.find((p) => !terkirim.has(p.id));
  const kirim = (p: Pelanggan) => {
    window.open(linkWa(p.wa, isiTemplat(teks, p.nama)), "_blank");
    setTerkirim((s) => new Set(s).add(p.id));
  };
  if (!penerima.length) return <p className="mt-2 text-sm text-teks-2">Belum ada pelanggan dengan nomor WhatsApp yang benar.</p>;
  return (
    <div className="mt-2 space-y-3">
      <div className="gulir-x -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
        {TEMPLAT.map((t) => <button key={t.t} type="button" aria-pressed={teks === t.isi} onClick={() => setTeks(t.isi)} className={`chip shrink-0 text-caption ${teks === t.isi ? "chip-aktif" : "text-teks-2"}`}>{t.t}</button>)}
      </div>
      <div>
        <label htmlFor="promo-teks" className="label">Pesan ({"{nama}"} diganti nama pelanggan)</label>
        <textarea id="promo-teks" className="input min-h-28 text-sm" value={teks} onChange={(e) => setTeks(e.target.value)} maxLength={1000} />
      </div>
      <p className="rounded-xl bg-kertas px-3 py-2 text-caption text-teks-2">Contoh: {isiTemplat(teks, penerima[0].nama)}</p>
      {berikut ? (
        <Tombol penuh ikon={MessageCircle} onClick={() => kirim(berikut)}><span className="min-w-0 truncate">Kirim ke {berikut.nama}</span> ({terkirim.size + 1}/{penerima.length})</Tombol>
      ) : (
        <p className="flex items-center justify-center gap-1.5 rounded-full bg-sukses-50 py-3 text-sm font-bold text-sukses"><Check size={16} />Semua {penerima.length} pesan sudah dibuka di WA</p>
      )}
      <ul className="divide-y divide-garis rounded-2xl bg-white px-3 ring-1 ring-garis">
        {penerima.map((p) => (
          <li key={p.id} className="flex items-center gap-2 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate">{p.nama}</span>
            {terkirim.has(p.id) ? <span className="flex items-center gap-1 text-caption font-bold text-sukses"><Check size={14} />Dibuka</span> : <button type="button" onClick={() => kirim(p)} className="min-h-11 rounded-full px-3 text-caption font-bold text-brand-700 active:bg-brand-50">Kirim</button>}
          </li>
        ))}
      </ul>
      <p className="text-caption text-teks-3">Kirim ke pelanggan yang pernah membeli atau setuju dihubungi, dan jangan terlalu sering supaya nomormu tidak dilaporkan spam.</p>
    </div>
  );
}
