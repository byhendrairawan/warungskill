"use client";
import { useKonfirmasi, useToast } from "@/components/Umpan";
import { AngkaMuat } from "@/components/AngkaMuat";
import { IkonOjol } from "@/components/ikon";
import { BilahModal, Chip, Kolom, Kotak, RupiahInput, Tombol, kelasTombol } from "@/components/dasar";
import { pesanGalat } from "@/lib/galat";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { ResepKartu } from "@/data/kategori";
import { useAuth } from "@/components/AuthProvider";
import { Istilah } from "@/components/Istilah";
import { Header } from "@/components/Nav";
import { BATAS } from "@/lib/batas";
import { Stat, Memuat, GagalMuat, NumInput } from "@/components/ui";
import { batasSusut, beratKotor, faktorSatuan, isiMencurigakan, isiTerlaluBesar, pilihanSatuanBeli, saranSusut, satuanBeliOtomatis } from "@/lib/satuan";
import { BAHAN, BAHAN_MAP } from "@/data/bahan";
import { bahanDenganHarga } from "@/lib/hitung";
import { idBaru } from "@/lib/antrean";
import { ambil, db } from "@/lib/db";
import { balikModal, hargaSaran, rupiah, angka } from "@/lib/hitung";
import { jadikanMenu as buatMenu } from "@/lib/jadikan-menu";
import { biayaItem, dariResep, hitungHpp, HPP_KOSONG, kemasanIkutPorsi, statusModal, uid, type DataHpp, type ItemHpp } from "@/lib/hpp";
import { bacaDraf, hapusDraf, kunciDraf, simpanDraf } from "@/lib/draf-hpp";
import Link from "next/link";
import { PeringatanHpp } from "@/components/PeringatanHpp";
import { cekHargaBerubah, perbaruiHarga } from "@/lib/peringatan-hpp";
import { ChevronDown, Copy, Plus, Trash2, Save, Store, Share2, ShieldCheck, CheckCircle2, AlertTriangle } from "lucide-react";

const SATUAN = ["gram", "ml", "butir", "buah", "lembar", "pcs"];

/** Kemasan yang paling sering dipakai, untuk ditambah sekali ketuk */
const KEMASAN_CEPAT = ["kemasan-mika", "kemasan-box-kecil", "kemasan-cup", "kemasan-plastik-klip", "kemasan-stiker", "kemasan-sendok"];

/** Biaya per masak yang sering terlupa. Tenaga kerja dihitung dari jam kerja x upah per jam. */
const BIAYA_CEPAT = [
  { nama: "Gas", rp: 3000 },
  { nama: "Listrik & air", rp: 2000 },
  { nama: "Transport belanja", rp: 5000 },
  { nama: "Penyusutan alat", rp: 1500 },
];

function TenagaKerja({ tambah }: { tambah: (nama: string, rp: number) => void }) {
  const [buka, setBuka] = useState(false);
  const [jam, setJam] = useState(2);
  const [upah, setUpah] = useState(15000);
  const [orang, setOrang] = useState(1);
  if (!buka) return <Chip onClick={() => setBuka(true)}>+ Tenaga kerja</Chip>;
  const total = Math.round(jam * upah * orang);
  return (
    <div className="mt-2 w-full rounded-2xl bg-brand-50 p-3">
      <p className="text-sm font-bold">Tenaga kerja sekali masak</p>
      <p className="text-caption text-teks-2">Termasuk waktumu sendiri, supaya untungnya tidak semu.</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <label className="text-caption text-teks-2">Jam kerja<NumInput label="Jam kerja" className="input mt-0.5 py-2" value={jam} onChange={setJam} /></label>
        <label className="text-caption text-teks-2">Upah/jam<NumInput label="Upah per jam" desimal={false} className="input mt-0.5 py-2" value={upah} onChange={setUpah} /></label>
        <label className="text-caption text-teks-2">Orang<NumInput label="Jumlah orang" desimal={false} className="input mt-0.5 py-2" value={orang} onChange={(n) => setOrang(Math.round(n))} /></label>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-sm">= <b>{rupiah(total)}</b></span>
        <span className="flex gap-1">
          <Tombol ukuran="sm" varian="hantu" onClick={() => setBuka(false)}>Batal</Tombol>
          <Tombol ukuran="sm" disabled={total <= 0} onClick={() => { tambah(`Tenaga kerja (${jam} jam${orang > 1 ? ` x ${orang} orang` : ""})`, total); setBuka(false); }}>Tambahkan</Tombol>
        </span>
      </div>
    </div>
  );
}

function Baris({ it, ubah, hapus }: { it: ItemHpp; ubah: (p: Partial<ItemHpp>) => void; hapus: () => void }) {
  const [bukaSusut, setBukaSusut] = useState(false);
  // Baris yang sudah lengkap tampil ringkas (satu baris), yang baru/belum lengkap langsung terbuka
  const [buka, setBuka] = useState(() => !it.nama.trim() || !(it.pakai > 0) || !(it.hargaBeli > 0) || isiMencurigakan(it) || isiTerlaluBesar(it));
  const faktor = faktorSatuan(it.satuan, it.satuanBeli);
  const isiTampil = it.isiBeli / faktor;
  const susut = batasSusut(it.susut);
  const saran = it.jenis === "bahan" ? saranSusut(it.nama) : null;
  const pilihKatalog = (nama: string) => {
    const b = BAHAN.find((x) => x.nama.toLowerCase() === nama.toLowerCase());
    if (b) ubah({ nama: b.nama, satuan: b.satuan, isiBeli: b.isiBeli, satuanBeli: satuanBeliOtomatis(b.satuan, b.isiBeli), hargaBeli: b.hargaBeli, jenis: b.jenis });
    else ubah({ nama });
  };
  if (it.jenis === "lain") {
    return (
      <div className="flex items-end gap-2 rounded-2xl bg-kertas/60 p-2">
        <div className="flex-1">
          <label className="block text-caption text-teks-2">Biaya lain per masak</label>
          <input aria-label="Biaya lain per masak" className="input py-2" value={it.nama} placeholder="Gas, listrik, tenaga..." onChange={(e) => ubah({ nama: e.target.value })} />
        </div>
        <div className="w-28">
          <label className="block text-caption text-teks-2">Rp</label>
          <NumInput label="Rp" desimal={false} className="input py-2" value={it.hargaBeli} onChange={(n) => ubah({ hargaBeli: n })} />
        </div>
        <button onClick={hapus} aria-label="Hapus baris" className="grid size-11 shrink-0 place-items-center rounded-lg text-teks-3 hover:bg-black/5 hover:text-bahaya"><Trash2 size={18} /></button>
      </div>
    );
  }
  const namaIsi = faktor === 1 ? it.satuan : it.satuanBeli;
  if (!buka)
    return (
      <button type="button" aria-expanded={false} onClick={() => setBuka(true)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-kertas/60 px-3 py-2 text-left active:bg-kertas">
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 font-semibold leading-snug">{it.nama}</span>
          <span className="block text-caption text-teks-2">{angka(it.pakai, 2)} {it.satuan} dari {angka(isiTampil, 2)} {namaIsi} ({rupiah(it.hargaBeli)}){susut ? `, susut ${angka(susut)}%` : ""}</span>
        </span>
        <span className="shrink-0 font-bold tabular-nums">{rupiah(biayaItem(it))}</span>
        <ChevronDown size={18} aria-hidden className="shrink-0 text-teks-3" />
      </button>
    );
  return (
    <div className="rounded-2xl bg-kertas/60 p-2">
      <div className="flex gap-2">
        <input list="katalog-bahan" aria-label={it.jenis === "kemasan" ? "Nama kemasan" : "Nama bahan"} className="input flex-1 py-2" value={it.nama} placeholder={it.jenis === "kemasan" ? "Nama kemasan" : "Nama bahan"} onChange={(e) => pilihKatalog(e.target.value)} />
        <button onClick={hapus} aria-label="Hapus baris" className="grid size-11 shrink-0 place-items-center rounded-lg text-teks-3 hover:bg-black/5 hover:text-bahaya"><Trash2 size={18} /></button>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[1.1fr_1.25fr_1.45fr] sm:gap-1.5">
        <div>
          <label className="block truncate text-caption text-teks-2">Harga beli</label>
          <NumInput label="Harga beli" desimal={false} className="input px-2.5 py-2" value={it.hargaBeli} onChange={(n) => ubah({ hargaBeli: n })} />
        </div>
        <div>
          <label className="block truncate text-caption text-teks-2">Isi kemasan</label>
          <div className="flex">
            <NumInput label="Isi kemasan" className="input min-w-0 rounded-r-none px-2 py-2" value={isiTampil} onChange={(n) => ubah({ isiBeli: n * faktor })} />
            <select aria-label="Satuan isi kemasan" className="w-[min(4.25rem,72px)] shrink-0 rounded-r-2xl border border-l-0 border-garis bg-white px-0.5 text-caption" value={faktor === 1 ? it.satuan : it.satuanBeli} onChange={(e) => ubah({ satuanBeli: e.target.value === it.satuan ? undefined : e.target.value, isiBeli: isiTampil * faktorSatuan(it.satuan, e.target.value) })}>
              {pilihanSatuanBeli(it.satuan).map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block truncate text-caption text-teks-2">Dipakai{susut ? " (bersih)" : ""}</label>
          <div className="flex">
            <NumInput label="Jumlah dipakai" className="input min-w-0 rounded-r-none px-2 py-2" value={it.pakai} onChange={(n) => ubah({ pakai: n })} />
            <select aria-label="Satuan" className="w-[min(4.25rem,72px)] shrink-0 rounded-r-2xl border border-l-0 border-garis bg-white px-0.5 text-caption" value={it.satuan} onChange={(e) => ubah({ satuan: e.target.value, satuanBeli: undefined, isiBeli: it.isiBeli / faktor })}>
              {SATUAN.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>
      {isiMencurigakan(it) && (
        <p role="alert" className="mt-1.5 rounded-xl bg-peringatan-50 px-2.5 py-1.5 text-caption text-peringatan">
          Isi {angka(it.isiBeli)} {it.satuan} untuk {rupiah(it.hargaBeli)}? Kalau belinya per kilo/liter,{" "}
          <button type="button" className="font-bold underline" onClick={() => ubah({ satuanBeli: it.satuan === "ml" ? "liter" : "kg", isiBeli: it.isiBeli * 1000 })}>
            ubah ke {angka(it.isiBeli)} {it.satuan === "ml" ? "liter" : "kg"}
          </button>
        </p>
      )}
      {isiTerlaluBesar(it) && (
        <p role="alert" className="mt-1.5 rounded-xl bg-peringatan-50 px-2.5 py-1.5 text-caption text-peringatan">
          Isi {angka(isiTampil)} {it.satuanBeli}? Kalau maksudnya {angka(isiTampil)} {it.satuan},{" "}
          <button type="button" className="font-bold underline" onClick={() => ubah({ satuanBeli: undefined, isiBeli: isiTampil })}>
            ubah ke {it.satuan}
          </button>
        </p>
      )}
      {it.jenis === "bahan" && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-caption text-teks-2">
          {susut || bukaSusut ? (
            <label className="flex items-center gap-1.5">
              Susut (kulit/tulang terbuang)
              <NumInput label="Susut persen" className="input w-14 px-2 py-1 text-center" value={susut} onChange={(n) => ubah({ susut: batasSusut(n) || undefined })} />%
            </label>
          ) : (
            <button type="button" className="-ml-1 min-h-11 rounded-full px-1 font-semibold text-brand-700 active:bg-brand-50" onClick={() => setBukaSusut(true)}>+ Susut (kulit/tulang terbuang)</button>
          )}
          {saran && saran.persen !== susut && (
            <Chip onClick={() => ubah({ susut: saran.persen })}>Biasanya ±{saran.persen}% ({saran.alasan})</Chip>
          )}
          {susut > 0 && it.pakai > 0 && <span className="w-full">Beli kotor ±{angka(beratKotor(it.pakai, susut))} {it.satuan} untuk dapat {angka(it.pakai)} {it.satuan} bersih.</span>}
        </div>
      )}
      <div className="mt-1 flex items-center justify-between gap-2 pl-1">
        <p className="text-caption text-teks-2">Biaya: <b className="text-sm text-tinta">{rupiah(biayaItem(it))}</b></p>
        <button type="button" disabled={!it.nama.trim()} onClick={() => setBuka(false)} className="min-h-11 rounded-full px-3 text-sm font-bold text-brand-700 active:bg-brand-50 disabled:opacity-40">Selesai</button>
      </div>
    </div>
  );
}

export default function Editor({ templat }: { templat: ResepKartu | null }) {
  const konfirmasi = useKonfirmasi();
  const toast = useToast();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, harga, siap } = useAuth();
  const [d, setD] = useState<DataHpp | null>(null);
  const [status, setStatus] = useState("");
  const [sibuk, setSibuk] = useState(false); // cegah ketuk dobel membuat hitungan / menu kembar
  const [samakanMenu, setSamakanMenu] = useState(false); // modal di menu jualan ikut diperbarui saat disimpan
  const [galatMuat, setGalatMuat] = useState("");
  const [ulang, setUlang] = useState(0);
  // Ada perubahan yang belum disimpan? Dipakai untuk penanda di layar & peringatan saat menutup halaman.
  const [kotor, setKotor] = useState(false);
  useEffect(() => {
    if (!kotor) return;
    const cegah = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", cegah);
    return () => window.removeEventListener("beforeunload", cegah);
  }, [kotor]);

  const porsiAwal = useRef(0); // hasil sekali masak sebelum diketik ulang
  const uidAkun = user?.id ?? null;
  const versi = useRef(0); // bertambah tiap perubahan, supaya ketikan saat "Menyimpan..." tidak dianggap ikut tersimpan
  const idCalon = useRef(""); // id hitungan baru yang belum berhasil disimpan
  const [drafDipulihkan, setDrafDipulihkan] = useState<DataHpp | null>(null); // isi sebelum draf dipakai, untuk "Buang draf"
  const pakai = (asli: DataHpp, sejak = 0) => {
    const draf = bacaDraf(kunciDraf(asli), uidAkun, sejak);
    setD(draf ? { ...draf.d, id: asli.id } : asli);
    setDrafDipulihkan(draf ? asli : null);
    setKotor(!!draf);
  };
  // Simpan draf di perangkat setengah detik setelah ketikan terakhir, dan saat halaman ditinggal
  const tundaDraf = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!d || !kotor) return;
    const tulis = () => {
      tundaDraf.current = null;
      simpanDraf(kunciDraf(d), uidAkun, d);
    };
    tundaDraf.current = tulis;
    const t = setTimeout(tulis, 500);
    return () => clearTimeout(t);
  }, [d, kotor, uidAkun]);
  useEffect(() => {
    const tulis = () => tundaDraf.current?.();
    window.addEventListener("pagehide", tulis);
    return () => {
      window.removeEventListener("pagehide", tulis);
      tulis();
    };
  }, []);

  useEffect(() => {
    if (!siap) return;
    if (id === "baru") {
      pakai(dariResep(templat, harga) || structuredClone(HPP_KOSONG));
      return;
    }
    setGalatMuat("");
    // Bila gagal memuat, JANGAN tampilkan form kosong: pengguna mengira datanya hilang
    // dan menyimpan ulang jadi hitungan ganda.
    ambil((sb) => sb.from("hpp").select("*").eq("id", id).maybeSingle())
      .then((data) => (data ? pakai(data as DataHpp, Date.parse((data as { updated_at?: string }).updated_at ?? "") || 0) : setGalatMuat("Hitungan ini tidak ditemukan. Mungkin sudah dihapus.")))
      .catch((e) => setGalatMuat(pesanGalat(e, "Gagal memuat hitungan")));
  }, [id, siap, ulang]); // eslint-disable-line react-hooks/exhaustive-deps

  if (galatMuat)
    return (
      <main>
        <Header judul="Kalkulator HPP" kembali="/hpp" />
        <GagalMuat pesan={galatMuat} onUlang={galatMuat.startsWith("Gagal") ? () => setUlang((n) => n + 1) : undefined} />
      </main>
    );
  if (!d) return <Memuat />;
  const h = hitungHpp(d);
  const saran = hargaSaran(h.hpp, d.target_margin);
  const jual = d.harga_jual ?? saran;
  const untung = jual - h.hpp;
  const modalAwal = h.total + d.modal_alat;
  const bep = balikModal(modalAwal, untung);
  const sm = statusModal(h.hpp, jual);
  const set = (p: Partial<DataHpp>) => {
    setD({ ...d, ...p });
    versi.current++;
    setKotor(true);
    if (status && status !== "Menyimpan...") setStatus(""); // "Tersimpan" lama jangan menipu setelah diubah lagi
  };
  // Peringatan hanya untuk hitungan tersimpan; hitungan baru sudah memakai harga terbaru
  const cek = d.id ? cekHargaBerubah(d, harga) : null;
  const pakaiHargaBaru = (jualBaru?: number) => {
    setD({ ...perbaruiHarga(d, harga), ...(jualBaru ? { harga_jual: jualBaru } : {}) });
    versi.current++;
    setKotor(true);
    setSamakanMenu(true);
    setStatus("Harga bahan diperbarui. Tekan Simpan supaya tersimpan.");
  };
  const ubahItem = (iid: string, p: Partial<ItemHpp>) => set({ items: d.items.map((i) => (i.id === iid ? { ...i, ...p } : i)) });
  const tambah = (jenis: ItemHpp["jenis"]) =>
    set({
      items: [
        ...d.items,
        jenis === "lain"
          ? { id: uid(), nama: "", jenis, pakai: 1, satuan: "", isiBeli: 1, hargaBeli: 0 }
          : { id: uid(), nama: "", jenis, pakai: jenis === "kemasan" ? d.porsi : 0, satuan: jenis === "kemasan" ? "pcs" : "gram", isiBeli: jenis === "kemasan" ? 50 : 1000, satuanBeli: jenis === "kemasan" ? undefined : "kg", hargaBeli: 0 },
      ],
    });

  const simpan = async () => {
    if (!user) return router.push("/masuk");
    if (sibuk) return;
    setSibuk(true);
    setStatus("Menyimpan...");
    try {
      await simpanKe();
    } catch (e) {
      setStatus(pesanGalat(e));
    } finally {
      setSibuk(false);
    }
  };
  const beresSimpan = (v: number, kunci: string) => {
    setDrafDipulihkan(null);
    if (versi.current !== v) return false; // sempat diubah lagi selama menyimpan: tetap ditandai belum disimpan
    tundaDraf.current = null;
    hapusDraf(kunci);
    setKotor(false);
    return true;
  };
  const buangDraf = () => {
    tundaDraf.current = null;
    hapusDraf(kunciDraf(d));
    setD(drafDipulihkan);
    setDrafDipulihkan(null);
    setKotor(false);
    setStatus("");
  };
  const salin = () => {
    setD({ ...d, id: undefined, nama: `${d.nama || "Tanpa nama"} (salinan)`.slice(0, 100), items: d.items.map((i) => ({ ...i, id: uid() })) });
    versi.current++;
    setDrafDipulihkan(null);
    setKotor(true);
    setStatus("");
    window.history.pushState(null, "", "/hpp/baru");
    window.scrollTo({ top: 0 });
    toast("Salinan dibuat. Ubah isinya lalu tekan Simpan.");
  };
  const simpanKe = async () => {
    if (!(d.porsi >= 1 && d.porsi <= 100_000)) return setStatus("Gagal menyimpan. Isi hasil sekali masak minimal 1.");
    const v = versi.current;
    const kunci = kunciDraf(d);
    const row = { nama: d.nama || "Tanpa nama", porsi: Math.round(d.porsi), satuan: d.satuan, items: d.items, target_margin: d.target_margin, harga_jual: jual, modal_alat: d.modal_alat, dari_resep: d.dari_resep, updated_at: new Date().toISOString() };
    if (d.id) {
      const { error } = await (await db()).from("hpp").update(row).eq("id", d.id);
      if (error) return setStatus(pesanGalat(error));
      const beres = beresSimpan(v, kunci);
      if (samakanMenu && d.nama) {
        // Menu jualan dengan nama sama ikut memakai modal terbaru supaya laporan untungnya benar
        const { data: m, error: em } = await (await db()).from("menu").update({ modal: Math.round(h.hpp), harga: jual }).eq("nama", d.nama).select("id");
        setSamakanMenu(false);
        if (em) return setStatus(pesanGalat(em, "Gagal memperbarui menu jualan (hitungan sudah tersimpan)"));
        return setStatus(m?.length ? "Tersimpan. Modal & harga di menu jualan ikut diperbarui." : "Tersimpan");
      }
      setStatus(beres ? "Tersimpan" : "");
    } else {
      idCalon.current ||= idBaru(); // tetap sama saat dicoba ulang, jadi hitungan tidak tersimpan dua kali
      const { data, error } = await (await db()).from("hpp").upsert({ ...row, id: idCalon.current }).select("id").single();
      if (error) return setStatus(pesanGalat(error));
      idCalon.current = "";
      hapusDraf(kunci);
      const beres = beresSimpan(v, kunci);
      setD((x) => ({ ...x!, id: data.id }));
      setStatus(beres ? "Tersimpan" : "");
      // Alamat diganti tanpa memuat ulang halaman, supaya yang sedang diketik tidak tertimpa versi server
      window.history.replaceState(null, "", `/hpp/${data.id}`);
    }
  };

  const galatStatus = /^Gagal|Coba lagi|offline|habis/i.test(status);
  const hapus = async () => {
    if (!d.id || !(await konfirmasi({ judul: "Hapus hitungan ini?", isi: d.nama || undefined, aksi: "Hapus", bahaya: true }))) return;
    const { error } = await db().then((sb) => sb.from("hpp").delete().eq("id", d.id!)).catch((e: unknown) => ({ error: e }));
    if (error) return setStatus(pesanGalat(error, "Gagal menghapus"));
    tundaDraf.current = null;
    hapusDraf(kunciDraf(d));
    setKotor(false);
    router.push("/hpp");
  };

  const jadikanMenu = async () => {
    if (!user) return router.push("/masuk");
    if (sibuk) return;
    setSibuk(true);
    try {
      const nama = d.nama.trim() || "Menu baru";
      const hasil = await buatMenu(await db(), { nama, harga: jual, modal: Math.round(h.hpp) }, konfirmasi);
      if (hasil) toast(hasil === "baru" ? `${nama} ditambahkan ke menu jualan` : `Harga dan modal ${nama} di menu jualan diperbarui`, { jenis: "sukses", aksi: { label: "Lihat", jalankan: () => router.push("/jualan/menu") } });
    } catch (e) {
      setStatus(pesanGalat(e, "Gagal menambah menu"));
    } finally {
      setSibuk(false);
    }
  };

  const teks = [
    `*HPP ${d.nama || "Resep"}* (${d.porsi} ${d.satuan})`,
    ...d.items.map((i) => `• ${i.nama || "-"}: ${rupiah(biayaItem(i))}${i.susut ? ` (susut ${i.susut}%)` : ""}`),
    `Total modal sekali masak: ${rupiah(h.total)}`,
    `HPP per ${d.satuan}: ${rupiah(h.hpp)}`,
    `Harga jual: ${rupiah(jual)} · Untung ${rupiah(untung)}/${d.satuan}`,
    Number.isFinite(bep) ? `Balik modal setelah ±${bep} ${d.satuan}` : "",
    "Dihitung dengan WarungSkill",
  ].filter(Boolean).join("\n");

  return (
    <main>
      <Header judul={d.id ? "Ubah Hitungan HPP" : "Hitung HPP"} kembali="/hpp" />
      <datalist id="katalog-bahan">{BAHAN.map((b) => <option key={b.key} value={b.nama} />)}</datalist>

      {cek && <PeringatanHpp c={cek} satuan={d.satuan || "porsi"} pakai={() => pakaiHargaBaru()} pakaiDanHarga={() => pakaiHargaBaru(cek.jualTetapUntung)} />}

      {drafDipulihkan && (
        <div className="mb-4">
          <Kotak nada="peringatan" role="status" judul="Melanjutkan yang belum disimpan" aksi={<Tombol varian="kedua" ukuran="sm" onClick={buangDraf}>{d.id ? "Pakai versi tersimpan" : "Mulai dari awal"}</Tombol>}>Perubahan terakhirmu di perangkat ini dikembalikan.</Kotak>
        </div>
      )}

      <section aria-live="polite" aria-label="Ringkasan hitungan" className="mb-4 xl:hidden rounded-3xl bg-white p-4 text-center shadow-angkat">
        <p className="text-sm font-semibold text-teks-2">Setiap 1 {d.satuan || "porsi"}{d.nama ? ` ${d.nama}` : ""}, kamu {untung >= 0 ? "untung" : "rugi"}</p>
        <p className={`mt-0.5 text-angka-besar font-extrabold leading-tight tracking-tight ${untung > 0 ? "text-untung" : untung < 0 ? "text-bahaya" : "text-teks-3"}`}>{rupiah(Math.abs(untung))}</p>
        <div className="mt-2"><BilahModal modal={h.hpp} jual={jual} tebal /></div>
        <div className="mt-3 grid grid-cols-3 rounded-2xl [&>span]:min-w-0 [&>span]:px-1.5 bg-brand-50 py-2.5">
          <span><span className="block text-caption text-teks-2">Modal</span><span className="font-extrabold"><AngkaMuat teks={rupiah(h.hpp)} maks={1} /></span></span>
          <span className="border-x border-brand-200"><span className="block text-caption text-teks-2">Jual</span><span className="font-extrabold"><AngkaMuat teks={rupiah(jual)} maks={1} /></span></span>
          <span><span className="block text-caption text-teks-2">Hasil</span><span className="font-extrabold">{angka(d.porsi)} {d.satuan}</span></span>
        </div>
      </section>

      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start xl:gap-6">
      <div className="min-w-0">
      <section className="kartu space-y-3 p-4">
        <Kolom label="Nama menu"><input className="input" value={d.nama} maxLength={BATAS.hpp.nama} placeholder="mis. Risol mayo" onChange={(e) => set({ nama: e.target.value })} /></Kolom>
        <div className="grid grid-cols-2 gap-3">
          <Kolom label="Hasil sekali masak" bantuan="Jumlah yang jadi dari 1x masak"><NumInput desimal={false} value={d.porsi} onChange={(n) => set({ porsi: n })} onFocus={() => { porsiAwal.current = d.porsi; }} onBlur={() => { const items = kemasanIkutPorsi(d.items, porsiAwal.current, d.porsi); if (items !== d.items) set({ items }); }} /></Kolom>
          <Kolom label="Satuan jual" bantuan="pcs, porsi, cup, botol"><input className="input" value={d.satuan} maxLength={BATAS.hpp.satuan} onChange={(e) => set({ satuan: e.target.value })} placeholder="pcs" /></Kolom>
        </div>
      </section>

      {(["bahan", "kemasan", "lain"] as const).map((j) => (
        <section key={j} className="kartu mt-4 p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="judul text-lg">{j === "bahan" ? "Bahan" : j === "kemasan" ? "Kemasan" : "Biaya lain"}</h2>
            <span className="text-sm font-bold text-teks-2">{rupiah(j === "bahan" ? h.bahan : j === "kemasan" ? h.kemasan : h.lain)}</span>
          </div>
          <div className="space-y-2">
            {d.items.filter((i) => i.jenis === j).map((it) => (
              <Baris key={it.id} it={it} ubah={(p) => ubahItem(it.id, p)} hapus={() => set({ items: d.items.filter((x) => x.id !== it.id) })} />
            ))}
          </div>
          <button onClick={() => tambah(j)} className="mt-2 -ml-2 flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-bold text-brand-700 active:bg-brand-50">
            <Plus size={16} /> Tambah {j === "lain" ? "biaya" : j}
          </button>
          {j === "bahan" && <p className="mt-1 text-caption text-teks-3">Tips: ketik nama bahan, pilih dari daftar agar harga terisi otomatis.</p>}
          {j === "kemasan" && (
            <div className="mt-1 flex flex-wrap gap-1.5" aria-label="Tambah kemasan cepat">
              {KEMASAN_CEPAT.filter((k) => !d.items.some((i) => i.nama === BAHAN_MAP[k]?.nama)).map((k) => {
                const b = bahanDenganHarga(k, harga)!;
                return <Chip key={k} onClick={() => set({ items: [...d.items, { id: uid(), nama: b.nama, jenis: "kemasan", pakai: d.porsi || 1, satuan: b.satuan, isiBeli: b.isiBeli, hargaBeli: b.hargaBeli }] })}>+ {b.nama.split(" ").slice(0, 2).join(" ")}</Chip>;
              })}
            </div>
          )}
          {j === "lain" && (
            <>
              <div className="mt-1 flex flex-wrap gap-1.5" aria-label="Tambah biaya cepat">
                {BIAYA_CEPAT.filter((x) => !d.items.some((i) => i.jenis === "lain" && i.nama.toLowerCase().startsWith(x.nama.toLowerCase()))).map((x) => (
                  <Chip key={x.nama} onClick={() => set({ items: [...d.items, { id: uid(), nama: x.nama, jenis: "lain", pakai: 1, satuan: "", isiBeli: 1, hargaBeli: x.rp }] })}>+ {x.nama}</Chip>
                ))}
                <TenagaKerja tambah={(nama, rp) => set({ items: [...d.items, { id: uid(), nama, jenis: "lain", pakai: 1, satuan: "", isiBeli: 1, hargaBeli: rp }] })} />
              </div>
              <p className="mt-1 text-caption text-teks-3">Biaya lain dihitung per sekali masak, lalu dibagi ke tiap {d.satuan || "porsi"}.</p>
            </>
          )}
        </section>
      ))}

      </div>
      <div className="min-w-0 xl:sticky xl:top-6">
      <section className="nota mt-6 pb-4 xl:mt-0">
        <div className="flex items-center justify-between gap-2 pt-1"><h2 className="judul text-lg">Hasil hitungan</h2><Istilah kata={["hpp", "margin", "balikModal", "susut"]} className="mr-0" /></div>
        <div className="my-2 hidden xl:block"><BilahModal modal={h.hpp} jual={jual} tebal /></div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Stat label="Modal sekali masak" nilai={rupiah(h.total)} />
          <Stat label={`Modal per ${d.satuan} (HPP)`} nilai={rupiah(h.hpp)} />
        </div>
        <div className="mt-3">
          <label className="label" htmlFor="hpp-target">Target untung: {d.target_margin}% dari harga jual</label>
          <input id="hpp-target" type="range" min={10} max={80} step={5} value={d.target_margin} onChange={(e) => set({ target_margin: Number(e.target.value), harga_jual: null })} className="h-11 w-full accent-brand-600" />
          <p className="text-sm">Harga jual saran: <b>{rupiah(saran)}</b></p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Kolom label="Harga jual kamu"><RupiahInput value={d.harga_jual ?? 0} placeholder={angka(saran)} onChange={(n) => set({ harga_jual: n > 0 ? n : null })} /></Kolom>
          <Kolom label="Modal alat (opsional)"><RupiahInput value={d.modal_alat} onChange={(n) => set({ modal_alat: n })} /></Kolom>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat label={`Untung/${d.satuan}`} nilai={rupiah(untung)} warna={untung > 0 ? "text-untung" : "text-bahaya"} kecil={jual > 0 ? `${angka((untung / jual) * 100)}%` : ""} />
          <Stat label="Untung sekali masak" nilai={rupiah(untung * d.porsi)} warna={untung > 0 ? "text-untung" : "text-bahaya"} />
          <Stat label="Balik modal" nilai={Number.isFinite(bep) ? `${angka(bep)} ${d.satuan}` : "Rugi"} kecil={`modal ${rupiah(modalAwal)}`} />
        </div>
        {sm && untung > 0 && (
          <p className={`mt-2 rounded-xl px-3 py-2 text-sm ${sm.tingkat === "sehat" ? "bg-untung-50 text-untung" : sm.tingkat === "tipis" ? "bg-peringatan-50 text-peringatan" : "bg-bahaya-50 text-bahaya"}`}>
            Modal <b>{angka(sm.persen)}%</b> dari harga jual.{" "}
            {sm.tingkat === "sehat" ? "Sehat: patokan umum usaha kuliner rumahan 30–45%." : sm.tingkat === "tipis" ? "Agak tipis. Patokan umum 30–45%, cek lagi harga jual atau porsi." : "Terlalu tipis: sedikit saja harga bahan naik, kamu bisa rugi."}
          </p>
        )}
        {untung <= 0 && <div className="mt-2"><Kotak nada="bahaya" role="note">Harga jual di bawah modal. Naikkan harga atau kurangi biaya bahan.</Kotak></div>}
        {h.hpp > 0 && jual > 0 && (
          <Link href={`/alat/harga-jual?nama=${encodeURIComponent(d.nama)}&hpp=${Math.round(h.hpp)}&jual=${Math.round(jual)}`} className="mt-3 flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-700">
            <IkonOjol size={18} aria-hidden /> Hitung harga GoFood/GrabFood, reseller & paket
          </Link>
        )}
        {d.items.some((i) => i.jenis === "bahan" && i.nama.trim()) && (
          <Link
            href={`/alat/halal?nama=${encodeURIComponent(d.nama)}&bahan=${encodeURIComponent(d.items.filter((i) => i.jenis === "bahan" && i.nama.trim()).map((i) => i.nama.trim()).join("\n").slice(0, 1500))}`}
            className="flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-700"
          >
            <ShieldCheck size={18} /> Cek bahan untuk sertifikat halal
          </Link>
        )}
      </section>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Tombol varian="kedua" ukuran="sm" ikon={Store} onClick={jadikanMenu} disabled={sibuk}>Jadikan menu</Tombol>
        <a className={kelasTombol({ varian: "kedua", ukuran: "sm" })} href={`https://wa.me/?text=${encodeURIComponent(teks)}`} target="_blank" rel="noreferrer"><Share2 size={18} aria-hidden />Bagikan</a>
      </div>
      {d.id && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Tombol varian="hantu" ukuran="sm" ikon={Copy} onClick={salin}>Salin hitungan</Tombol>
          <Tombol varian="bahaya" ukuran="sm" ikon={Trash2} onClick={hapus}>Hapus hitungan ini</Tombol>
        </div>
      )}
      {!user && <p className="mt-2 text-center text-caption text-teks-2">Masuk dulu supaya hitungan bisa disimpan.</p>}
      </div>
      </div>

      {/* Bar simpan menempel di bawah: selalu terlihat saat ada perubahan, jadi tidak perlu gulir ke akhir halaman */}
      <div className="sticky bottom-[92px] z-10 mt-4 flex items-center gap-3 rounded-3xl bg-white p-3 pl-4 shadow-angkat ring-1 ring-garis lg:bottom-4">
        <p role="status" className={`flex min-w-0 flex-1 items-center gap-1.5 text-sm font-semibold ${galatStatus ? "text-bahaya" : status && status !== "Menyimpan..." ? "text-untung" : "text-teks-2"}`}>
          {status && status !== "Menyimpan..." && (galatStatus ? <AlertTriangle size={16} className="shrink-0" aria-hidden /> : <CheckCircle2 size={16} className="shrink-0" aria-hidden />)}
          {kotor && !status ? (<><span aria-hidden className="size-2 shrink-0 rounded-full bg-kunyit-500" />Ada perubahan yang belum disimpan</>) : status === "Menyimpan..." ? "" : status || (d.id ? "Semua perubahan tersimpan" : "Belum disimpan")}
        </p>
        <Tombol ikon={Save} memuat={sibuk && status === "Menyimpan..."} disabled={sibuk} onClick={simpan} className="shrink-0">Simpan</Tombol>
      </div>
    </main>
  );
}
