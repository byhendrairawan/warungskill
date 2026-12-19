"use client";
import { useKonfirmasi } from "@/components/Umpan";
import { pesanGalat } from "@/lib/galat";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { ResepKartu } from "@/data/kategori";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { Stat, Memuat, GagalMuat, NumInput } from "@/components/ui";
import { batasSusut, beratKotor, faktorSatuan, isiMencurigakan, isiTerlaluBesar, pilihanSatuanBeli, saranSusut, satuanBeliOtomatis } from "@/lib/satuan";
import { BAHAN, BAHAN_MAP } from "@/data/bahan";
import { bahanDenganHarga } from "@/lib/hitung";
import { ambil, db } from "@/lib/db";
import { balikModal, hargaSaran, rupiah, angka } from "@/lib/hitung";
import { biayaItem, dariResep, hitungHpp, HPP_KOSONG, statusModal, uid, type DataHpp, type ItemHpp } from "@/lib/hpp";
import Link from "next/link";
import { PeringatanHpp } from "@/components/PeringatanHpp";
import { cekHargaBerubah, perbaruiHarga } from "@/lib/peringatan-hpp";
import { Plus, Trash2, Save, Store, Share2, Bike, ShieldCheck } from "lucide-react";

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
  if (!buka) return <button type="button" onClick={() => setBuka(true)} className="chip text-xs">+ Tenaga kerja</button>;
  const total = Math.round(jam * upah * orang);
  return (
    <div className="mt-2 w-full rounded-2xl bg-brand-50 p-3">
      <p className="text-sm font-bold">Tenaga kerja sekali masak</p>
      <p className="text-xs text-teks-2">Termasuk waktumu sendiri, supaya untungnya tidak semu.</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <label className="text-xs text-teks-2">Jam kerja<NumInput label="Jam kerja" className="input mt-0.5 py-2" value={jam} onChange={setJam} /></label>
        <label className="text-xs text-teks-2">Upah/jam<NumInput label="Upah per jam" desimal={false} className="input mt-0.5 py-2" value={upah} onChange={setUpah} /></label>
        <label className="text-xs text-teks-2">Orang<NumInput label="Jumlah orang" desimal={false} className="input mt-0.5 py-2" value={orang} onChange={(n) => setOrang(Math.round(n))} /></label>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-sm">= <b>{rupiah(total)}</b></span>
        <span className="flex gap-1">
          <button type="button" onClick={() => setBuka(false)} className="min-h-10 rounded-full px-3 text-sm font-bold text-teks-2">Batal</button>
          <button type="button" disabled={total <= 0} onClick={() => { tambah(`Tenaga kerja (${jam} jam${orang > 1 ? ` x ${orang} orang` : ""})`, total); setBuka(false); }} className="min-h-10 rounded-full bg-brand-600 px-4 text-sm font-bold text-white disabled:opacity-50">Tambahkan</button>
        </span>
      </div>
    </div>
  );
}

function Baris({ it, ubah, hapus }: { it: ItemHpp; ubah: (p: Partial<ItemHpp>) => void; hapus: () => void }) {
  const [bukaSusut, setBukaSusut] = useState(false);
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
          <label className="block text-xs text-teks-2">Biaya lain per masak</label>
          <input aria-label="Biaya lain per masak" className="input py-2" value={it.nama} placeholder="Gas, listrik, tenaga..." onChange={(e) => ubah({ nama: e.target.value })} />
        </div>
        <div className="w-28">
          <label className="block text-xs text-teks-2">Rp</label>
          <NumInput label="Rp" desimal={false} className="input py-2" value={it.hargaBeli} onChange={(n) => ubah({ hargaBeli: n })} />
        </div>
        <button onClick={hapus} aria-label="Hapus baris" className="grid size-10 shrink-0 place-items-center rounded-lg text-teks-3 hover:bg-black/5 hover:text-cabai-500"><Trash2 size={18} /></button>
      </div>
    );
  }
  return (
    <div className="rounded-2xl bg-kertas/60 p-2">
      <div className="flex gap-2">
        <input list="katalog-bahan" aria-label={it.jenis === "kemasan" ? "Nama kemasan" : "Nama bahan"} className="input flex-1 py-2" value={it.nama} placeholder={it.jenis === "kemasan" ? "Nama kemasan" : "Nama bahan"} onChange={(e) => pilihKatalog(e.target.value)} />
        <button onClick={hapus} aria-label="Hapus baris" className="grid size-10 shrink-0 place-items-center rounded-lg text-teks-3 hover:bg-black/5 hover:text-cabai-500"><Trash2 size={18} /></button>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-[1.1fr_1.25fr_1.45fr] sm:gap-1.5">
        <div>
          <label className="block truncate text-xs text-teks-2">Harga beli</label>
          <NumInput label="Harga beli" desimal={false} className="input px-2.5 py-2" value={it.hargaBeli} onChange={(n) => ubah({ hargaBeli: n })} />
        </div>
        <div>
          <label className="block truncate text-xs text-teks-2">Isi kemasan</label>
          <div className="flex">
            <NumInput label="Isi kemasan" className="input min-w-0 rounded-r-none px-2 py-2" value={isiTampil} onChange={(n) => ubah({ isiBeli: n * faktor })} />
            <select aria-label="Satuan isi kemasan" className="w-[4.25rem] shrink-0 rounded-r-2xl border border-l-0 border-garis bg-white px-0.5 text-xs" value={faktor === 1 ? it.satuan : it.satuanBeli} onChange={(e) => ubah({ satuanBeli: e.target.value === it.satuan ? undefined : e.target.value, isiBeli: isiTampil * faktorSatuan(it.satuan, e.target.value) })}>
              {pilihanSatuanBeli(it.satuan).map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block truncate text-xs text-teks-2">Dipakai{susut ? " (bersih)" : ""}</label>
          <div className="flex">
            <NumInput label="Jumlah dipakai" className="input min-w-0 rounded-r-none px-2 py-2" value={it.pakai} onChange={(n) => ubah({ pakai: n })} />
            <select aria-label="Satuan" className="w-[4.25rem] shrink-0 rounded-r-2xl border border-l-0 border-garis bg-white px-0.5 text-xs" value={it.satuan} onChange={(e) => ubah({ satuan: e.target.value, satuanBeli: undefined, isiBeli: it.isiBeli / faktor })}>
              {SATUAN.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </div>
      {isiMencurigakan(it) && (
        <p role="alert" className="mt-1.5 rounded-xl bg-kunyit-100 px-2.5 py-1.5 text-xs text-tinta">
          Isi {angka(it.isiBeli)} {it.satuan} untuk {rupiah(it.hargaBeli)}? Kalau belinya per kilo/liter,{" "}
          <button type="button" className="font-bold underline" onClick={() => ubah({ satuanBeli: it.satuan === "ml" ? "liter" : "kg", isiBeli: it.isiBeli * 1000 })}>
            ubah ke {angka(it.isiBeli)} {it.satuan === "ml" ? "liter" : "kg"}
          </button>
        </p>
      )}
      {isiTerlaluBesar(it) && (
        <p role="alert" className="mt-1.5 rounded-xl bg-kunyit-100 px-2.5 py-1.5 text-xs text-tinta">
          Isi {angka(isiTampil)} {it.satuanBeli}? Kalau maksudnya {angka(isiTampil)} {it.satuan},{" "}
          <button type="button" className="font-bold underline" onClick={() => ubah({ satuanBeli: undefined, isiBeli: isiTampil })}>
            ubah ke {it.satuan}
          </button>
        </p>
      )}
      {it.jenis === "bahan" && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-teks-2">
          {susut || bukaSusut ? (
            <label className="flex items-center gap-1.5">
              Susut (kulit/tulang terbuang)
              <NumInput label="Susut persen" className="input w-14 px-2 py-1 text-center" value={susut} onChange={(n) => ubah({ susut: batasSusut(n) || undefined })} />%
            </label>
          ) : (
            <button type="button" className="min-h-8 font-semibold text-brand-700" onClick={() => setBukaSusut(true)}>+ Susut</button>
          )}
          {saran && saran.persen !== susut && (
            <button type="button" className="chip min-h-8 text-xs" onClick={() => ubah({ susut: saran.persen })}>Biasanya ±{saran.persen}% ({saran.alasan})</button>
          )}
          {susut > 0 && it.pakai > 0 && <span className="w-full">Beli kotor ±{angka(beratKotor(it.pakai, susut))} {it.satuan} untuk dapat {angka(it.pakai)} {it.satuan} bersih.</span>}
        </div>
      )}
      <p className="mt-1 text-right text-xs text-teks-2">Biaya: <b>{rupiah(biayaItem(it))}</b></p>
    </div>
  );
}

export default function Editor({ templat }: { templat: ResepKartu | null }) {
  const konfirmasi = useKonfirmasi();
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

  useEffect(() => {
    if (!siap) return;
    if (id === "baru") {
      setD(dariResep(templat, harga) || structuredClone(HPP_KOSONG));
      return;
    }
    setGalatMuat("");
    // Bila gagal memuat, JANGAN tampilkan form kosong: pengguna mengira datanya hilang
    // dan menyimpan ulang jadi hitungan ganda.
    ambil((sb) => sb.from("hpp").select("*").eq("id", id).maybeSingle())
      .then((data) => (data ? setD(data as DataHpp) : setGalatMuat("Hitungan ini tidak ditemukan. Mungkin sudah dihapus.")))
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
    setKotor(true);
    if (status && status !== "Menyimpan...") setStatus(""); // "Tersimpan" lama jangan menipu setelah diubah lagi
  };
  // Peringatan hanya untuk hitungan tersimpan; hitungan baru sudah memakai harga terbaru
  const cek = d.id ? cekHargaBerubah(d, harga) : null;
  const pakaiHargaBaru = (jualBaru?: number) => {
    setD({ ...perbaruiHarga(d, harga), ...(jualBaru ? { harga_jual: jualBaru } : {}) });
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
  const simpanKe = async () => {
    const row = { nama: d.nama || "Tanpa nama", porsi: d.porsi, satuan: d.satuan, items: d.items, target_margin: d.target_margin, harga_jual: jual, modal_alat: d.modal_alat, dari_resep: d.dari_resep, updated_at: new Date().toISOString() };
    if (d.id) {
      const { error } = await (await db()).from("hpp").update(row).eq("id", d.id);
      if (error) return setStatus(pesanGalat(error));
      setKotor(false);
      if (samakanMenu && d.nama) {
        // Menu jualan dengan nama sama ikut memakai modal terbaru supaya laporan untungnya benar
        const { data: m, error: em } = await (await db()).from("menu").update({ modal: Math.round(h.hpp), harga: jual }).eq("nama", d.nama).select("id");
        setSamakanMenu(false);
        if (em) return setStatus(pesanGalat(em, "Gagal memperbarui menu jualan (hitungan sudah tersimpan)"));
        return setStatus(m?.length ? "Tersimpan. Modal & harga di menu jualan ikut diperbarui." : "Tersimpan");
      }
      setStatus("Tersimpan");
    } else {
      const { data, error } = await (await db()).from("hpp").insert(row).select("id").single();
      if (error) return setStatus(pesanGalat(error));
      setKotor(false);
      setD({ ...d, id: data.id });
      setStatus("Tersimpan");
      router.replace(`/hpp/${data.id}`);
    }
  };

  const hapus = async () => {
    if (!d.id || !(await konfirmasi({ judul: "Hapus hitungan ini?", isi: d.nama || undefined, aksi: "Hapus", bahaya: true }))) return;
    const { error } = await (await db()).from("hpp").delete().eq("id", d.id);
    if (error) return setStatus(pesanGalat(error, "Gagal menghapus"));
    setKotor(false);
    router.push("/hpp");
  };

  const jadikanMenu = async () => {
    if (!user) return router.push("/masuk");
    if (sibuk) return;
    setSibuk(true);
    const { error } = await db()
      .then((sb) => sb.from("menu").insert({ nama: d.nama || "Menu baru", harga: jual, modal: Math.round(h.hpp) }))
      .catch((e: unknown) => ({ error: e }));
    setSibuk(false);
    setStatus(error ? pesanGalat(error, "Gagal menambah menu") : "Ditambahkan ke menu jualan");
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

      <section aria-live="polite" aria-label="Ringkasan hitungan" className="mb-4 rounded-3xl bg-white p-4 text-center shadow-angkat">
        <p className="text-sm font-semibold text-teks-2">Setiap 1 {d.satuan || "porsi"}{d.nama ? ` ${d.nama}` : ""}, kamu {untung >= 0 ? "untung" : "rugi"}</p>
        <p className={`mt-0.5 text-angka-besar font-extrabold leading-tight tracking-tight ${untung > 0 ? "text-untung" : untung < 0 ? "text-cabai-600" : "text-teks-3"}`}>{rupiah(Math.abs(untung))}</p>
        <div className="mt-3 grid grid-cols-3 rounded-2xl bg-brand-50 py-2.5">
          <span><span className="block text-xs text-teks-2">Modal</span><span className="font-extrabold">{rupiah(h.hpp)}</span></span>
          <span className="border-x border-brand-200"><span className="block text-xs text-teks-2">Jual</span><span className="font-extrabold">{rupiah(jual)}</span></span>
          <span><span className="block text-xs text-teks-2">Hasil</span><span className="font-extrabold">{angka(d.porsi)} {d.satuan}</span></span>
        </div>
      </section>

      <section className="kartu space-y-3 p-4">
        <div>
          <label className="label">Nama menu</label>
          <input aria-label="Nama menu" className="input" value={d.nama} placeholder="mis. Risol mayo" onChange={(e) => set({ nama: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Hasil sekali masak</label>
            <NumInput label="Hasil sekali masak" value={d.porsi} onChange={(n) => set({ porsi: n })} />
          </div>
          <div>
            <label className="label">Satuan jual</label>
            <input aria-label="Satuan jual" className="input" value={d.satuan} onChange={(e) => set({ satuan: e.target.value })} placeholder="pcs, porsi, cup" />
          </div>
        </div>
      </section>

      {(["bahan", "kemasan", "lain"] as const).map((j) => (
        <section key={j} className="kartu mt-4 p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="judul text-lg">{j === "bahan" ? "Bahan" : j === "kemasan" ? "Kemasan" : "Biaya lain"}</h3>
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
          {j === "bahan" && <p className="mt-1 text-xs text-teks-3">Tips: ketik nama bahan, pilih dari daftar agar harga terisi otomatis.</p>}
          {j === "kemasan" && (
            <div className="mt-1 flex flex-wrap gap-1.5" aria-label="Tambah kemasan cepat">
              {KEMASAN_CEPAT.filter((k) => !d.items.some((i) => i.nama === BAHAN_MAP[k]?.nama)).map((k) => {
                const b = bahanDenganHarga(k, harga)!;
                return <button key={k} type="button" className="chip text-xs" onClick={() => set({ items: [...d.items, { id: uid(), nama: b.nama, jenis: "kemasan", pakai: d.porsi || 1, satuan: b.satuan, isiBeli: b.isiBeli, hargaBeli: b.hargaBeli }] })}>+ {b.nama.split(" ").slice(0, 2).join(" ")}</button>;
              })}
            </div>
          )}
          {j === "lain" && (
            <>
              <div className="mt-1 flex flex-wrap gap-1.5" aria-label="Tambah biaya cepat">
                {BIAYA_CEPAT.filter((x) => !d.items.some((i) => i.jenis === "lain" && i.nama.toLowerCase().startsWith(x.nama.toLowerCase()))).map((x) => (
                  <button key={x.nama} type="button" className="chip text-xs" onClick={() => set({ items: [...d.items, { id: uid(), nama: x.nama, jenis: "lain", pakai: 1, satuan: "", isiBeli: 1, hargaBeli: x.rp }] })}>+ {x.nama}</button>
                ))}
                <TenagaKerja tambah={(nama, rp) => set({ items: [...d.items, { id: uid(), nama, jenis: "lain", pakai: 1, satuan: "", isiBeli: 1, hargaBeli: rp }] })} />
              </div>
              <p className="mt-1 text-xs text-teks-3">Biaya lain dihitung per sekali masak, lalu dibagi ke tiap {d.satuan || "porsi"}.</p>
            </>
          )}
        </section>
      ))}

      <section className="nota mt-6 pb-4">
        <h3 className="judul pt-2 text-lg">Hasil hitungan</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Stat label="Modal sekali masak" nilai={rupiah(h.total)} />
          <Stat label={`HPP per ${d.satuan}`} nilai={rupiah(h.hpp)} />
        </div>
        <div className="mt-3">
          <label className="label">Target untung: {d.target_margin}% dari harga jual</label>
          <input type="range" min={10} max={80} step={5} value={d.target_margin} onChange={(e) => set({ target_margin: Number(e.target.value), harga_jual: null })} aria-label="Target untung" className="w-full accent-brand-600" />
          <p className="text-sm">Harga jual saran: <b>{rupiah(saran)}</b></p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label className="label">Harga jual kamu</label>
            <NumInput label="Harga jual kamu" desimal={false} value={d.harga_jual ?? 0} placeholder={String(saran)} onChange={(n) => set({ harga_jual: n > 0 ? n : null })} />
          </div>
          <div>
            <label className="label">Modal alat (opsional)</label>
            <NumInput label="Modal alat (opsional)" desimal={false} value={d.modal_alat} placeholder="0" onChange={(n) => set({ modal_alat: n })} />
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat label={`Untung/${d.satuan}`} nilai={rupiah(untung)} warna={untung > 0 ? "text-untung" : "text-cabai-600"} kecil={jual > 0 ? `${angka((untung / jual) * 100)}%` : ""} />
          <Stat label="Untung sekali masak" nilai={rupiah(untung * d.porsi)} warna={untung > 0 ? "text-untung" : "text-cabai-600"} />
          <Stat label="Balik modal" nilai={Number.isFinite(bep) ? `${angka(bep)} ${d.satuan}` : "Rugi"} kecil={`modal ${rupiah(modalAwal)}`} />
        </div>
        {sm && untung > 0 && (
          <p className={`mt-2 rounded-xl px-3 py-2 text-sm ${sm.tingkat === "sehat" ? "bg-untung-50 text-untung" : sm.tingkat === "tipis" ? "bg-kunyit-100 text-tinta" : "bg-cabai-500/10 text-cabai-600"}`}>
            Modal <b>{angka(sm.persen)}%</b> dari harga jual.{" "}
            {sm.tingkat === "sehat" ? "Sehat: patokan umum usaha kuliner rumahan 30–45%." : sm.tingkat === "tipis" ? "Agak tipis. Patokan umum 30–45%, cek lagi harga jual atau porsi." : "Terlalu tipis: sedikit saja harga bahan naik, kamu bisa rugi."}
          </p>
        )}
        {untung <= 0 && <p className="mt-2 text-sm font-semibold text-cabai-500">Harga jual di bawah modal. Naikkan harga atau kurangi biaya bahan.</p>}
        {h.hpp > 0 && jual > 0 && (
          <Link href={`/alat/harga-jual?nama=${encodeURIComponent(d.nama)}&hpp=${Math.round(h.hpp)}&jual=${Math.round(jual)}`} className="mt-3 flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-700">
            <Bike size={18} /> Hitung harga GoFood/GrabFood, reseller & paket
          </Link>
        )}
        {d.items.some((i) => i.jenis === "bahan" && i.nama.trim()) && (
          <Link
            href={`/alat/halal?nama=${encodeURIComponent(d.nama)}&bahan=${encodeURIComponent(d.items.filter((i) => i.jenis === "bahan" && i.nama.trim()).map((i) => i.nama.trim()).join("\n").slice(0, 1500))}`}
            className="flex min-h-10 items-center gap-2 text-sm font-semibold text-brand-700"
          >
            <ShieldCheck size={18} /> Cek bahan untuk sertifikat halal
          </Link>
        )}
      </section>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button className="tombol" onClick={simpan} disabled={sibuk}><Save size={18} />{sibuk && status === "Menyimpan..." ? "Menyimpan..." : "Simpan"}</button>
        <button className="tombol-2" onClick={jadikanMenu} disabled={sibuk}><Store size={18} />Jadikan menu</button>
        <a className="tombol-2" href={`https://wa.me/?text=${encodeURIComponent(teks)}`} target="_blank" rel="noreferrer"><Share2 size={18} />Bagikan</a>
        {d.id && <button className="tombol-2 text-cabai-500" onClick={hapus}><Trash2 size={18} />Hapus</button>}
      </div>
      {kotor && !status && <p role="status" className="mt-2 text-center text-sm font-semibold text-teks-2">Ada perubahan yang belum disimpan</p>}
      {status && <p role="status" className={`mt-2 text-center text-sm font-semibold ${/^Gagal|Coba lagi|offline|habis/.test(status) ? "text-cabai-600" : status === "Menyimpan..." ? "text-teks-2" : "text-untung"}`}>{status}</p>}
      {!user && <p className="mt-2 text-center text-xs text-teks-2">Masuk dulu supaya hitungan bisa disimpan.</p>}
    </main>
  );
}
