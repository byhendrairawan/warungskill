"use client";
import { Kotak } from "@/components/dasar";
import { NumInput } from "@/components/ui";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toPng } from "html-to-image";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { ambil } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import type { Kategori } from "@/data/kategori";
import type { DataHpp } from "@/lib/hpp";
import {
  alergen, kodeProduksi, komposisi, muatA4, pirtValid, tambahHari, tanggalLabel,
  NAMA_SIMPAN, PX_PER_MM, SARAN_SIMPAN, SIMPAN_AWAL, UKURAN_LABEL, UMUR_SIMPAN, type Simpan, type UkuranK,
} from "@/lib/label";
import { Download, FileImage, Info } from "lucide-react";

export type ResepLabel = {
  slug: string;
  nama: string;
  kategori: Kategori;
  nonHalal: boolean;
  hasil: number;
  satuan: string;
  bahan: { nama: string; jumlah: number; satuan: string }[];
};
type HppRingkas = Pick<DataHpp, "nama" | "items" | "satuan"> & { id: string };
type Sumber = "resep" | "hpp" | "tulis";

const TEMA = [
  { n: "Daun", bg: "#1F7A4D", fg: "#FFFFFF", lembut: "#ECF7F0" },
  { n: "Cabai", bg: "#C8322B", fg: "#FFFFFF", lembut: "#FFF0EF" },
  { n: "Kunyit", bg: "#F5B400", fg: "#2B1B00", lembut: "#FFF8E1" },
  { n: "Cokelat", bg: "#5B3A29", fg: "#FFF8EE", lembut: "#F8EFE7" },
  { n: "Hitam", bg: "#1D1D1D", fg: "#FFFFFF", lembut: "#F2F2F2" },
];
type Tema = (typeof TEMA)[number];

const FONT = "var(--font-jakarta), system-ui, sans-serif";
const LS = "ws_label_usaha";

type Isi = {
  usaha: string;
  produk: string;
  komposisi: string;
  alergen: string;
  berat: string;
  alamat: string;
  wa: string;
  pirt: string;
  halal: string;
  nonHalal: boolean;
  tglProduksi: string;
  simpan: Simpan;
  hari: number;
  batch: string;
};

const hariIni = () => {
  const t = new Date();
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
};

/** Isi label. Ukuran huruf dikecilkan otomatis sampai semua teks muat di stiker. */
function Label({ d, t, w, h }: { d: Isi; t: Tema; w: number; h: number }) {
  const W = w * PX_PER_MM, H = h * PX_PER_MM;
  const box = useRef<HTMLDivElement>(null);
  const [skala, setSkala] = useState(1);
  const dasar = Math.min(W, H * 1.25) / 600; // satuan huruf relatif ukuran stiker

  // Kecilkan bertahap selama isi melebihi tinggi stiker
  useLayoutEffect(() => {
    setSkala(1);
  }, [d, w, h]);
  useLayoutEffect(() => {
    const el = box.current;
    if (el && el.scrollHeight > el.clientHeight + 1 && skala > 0.5) setSkala((s) => Math.round((s - 0.05) * 100) / 100);
  }, [skala, d, w, h]);

  const u = dasar * skala;
  const kedaluwarsa = tanggalLabel(tambahHari(d.tglProduksi, Math.max(0, d.hari)));
  const pad = 22 * dasar;
  const kecil = { fontSize: 19 * u, lineHeight: 1.25, margin: 0 } as const;

  return (
    <div style={{ width: W, height: H, background: "#fff", color: "#1d1d1d", fontFamily: FONT, boxSizing: "border-box", border: `${4 * dasar}px solid ${t.bg}`, borderRadius: 18 * dasar, overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div style={{ background: t.bg, color: t.fg, padding: `${pad * 0.7}px ${pad}px`, textAlign: "center" }}>
        {d.usaha && <p style={{ fontSize: 20 * u, fontWeight: 700, margin: 0, opacity: 0.9, letterSpacing: 1 * u, textTransform: "uppercase" }}>{d.usaha}</p>}
        <p style={{ fontSize: 44 * u, fontWeight: 800, margin: 0, lineHeight: 1.05 }}>{d.produk || "Nama produk"}</p>
      </div>
      <div ref={box} style={{ flex: 1, overflow: "hidden", padding: `${pad * 0.6}px ${pad}px ${pad * 0.5}px`, display: "flex", flexDirection: "column", gap: 8 * u }}>
        {d.komposisi.trim() && (
          <p style={kecil}><b>Komposisi:</b> {d.komposisi.trim().replace(/[.\s]+$/, "")}.</p>
        )}
        {d.alergen.trim() && <p style={{ ...kecil, fontWeight: 800 }}>Mengandung alergen: {d.alergen.trim()}.</p>}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: `${6 * u}px ${12 * u}px`, background: t.lembut, borderRadius: 10 * u, padding: `${8 * u}px ${12 * u}px` }}>
          {d.berat && <p style={kecil}><b>Berat/isi bersih</b><br />{d.berat}</p>}
          <p style={kecil}><b>Kode produksi</b><br />{kodeProduksi(d.tglProduksi, d.batch)}</p>
          <p style={kecil}><b>Tgl produksi</b><br />{tanggalLabel(d.tglProduksi)}</p>
          <p style={{ ...kecil, color: "#B42318" }}><b>Baik digunakan sebelum</b><br /><b>{kedaluwarsa}</b></p>
        </div>
        <p style={kecil}>{SARAN_SIMPAN[d.simpan]}</p>
        <p style={kecil}>
          <b>Diproduksi oleh:</b> {d.usaha || "-"}
          {d.alamat && <>, {d.alamat}</>}
          {d.wa && <> · WA {d.wa}</>}
        </p>
        <div style={{ marginTop: "auto", display: "flex", gap: 10 * u, flexWrap: "wrap", alignItems: "center" }}>
          {d.pirt && <span style={{ fontSize: 19 * u, fontWeight: 800, border: `${2 * u}px solid #1d1d1d`, borderRadius: 8 * u, padding: `${3 * u}px ${10 * u}px` }}>P-IRT No. {d.pirt}</span>}
          {d.nonHalal ? (
            <span style={{ fontSize: 22 * u, fontWeight: 800, background: "#B42318", color: "#fff", borderRadius: 8 * u, padding: `${3 * u}px ${12 * u}px` }}>NON-HALAL · MENGANDUNG BABI</span>
          ) : (
            d.halal && <span style={{ fontSize: 19 * u, fontWeight: 800, border: `${2 * u}px solid #1F7A4D`, color: "#1F7A4D", borderRadius: 8 * u, padding: `${3 * u}px ${10 * u}px` }}>Sertifikat Halal {d.halal}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LabelKemasan({ resep }: { resep: ResepLabel[] }) {
  const q = useSearchParams();
  const { user, profil } = useAuth();
  const [sumber, setSumber] = useState<Sumber>(q.get("hpp") ? "hpp" : "resep");
  const [slug, setSlug] = useState(() => {
    const s = q.get("resep");
    return s && resep.some((r) => r.slug === s) ? s : resep[0]?.slug ?? "";
  });
  const [hppList, setHppList] = useState<HppRingkas[]>([]);
  const [hppId, setHppId] = useState(q.get("hpp") ?? "");
  const [ukuran, setUkuran] = useState<UkuranK>("persegi-8x5");
  const [tema, setTema] = useState(0);
  const [proses, setProses] = useState("");
  const [err, setErr] = useState("");
  const [kategori, setKategori] = useState<Kategori>("jajanan-gurih");
  const [d, setD] = useState<Isi>({
    usaha: "", produk: "", komposisi: "", alergen: "", berat: "", alamat: "", wa: "", pirt: "", halal: "", nonHalal: false,
    tglProduksi: hariIni(), simpan: "ruang", hari: 1, batch: "A",
  });
  const set = (p: Partial<Isi>) => setD((x) => ({ ...x, ...p }));

  // Data usaha diingat di perangkat (alamat, P-IRT, warna, ukuran)
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(LS) ?? "{}");
      setD((x) => ({ ...x, usaha: v.usaha ?? x.usaha, alamat: v.alamat ?? "", wa: v.wa ?? x.wa, pirt: v.pirt ?? "" }));
      if (typeof v.tema === "number" && TEMA[v.tema]) setTema(v.tema);
      if (UKURAN_LABEL.some((x) => x.k === v.ukuran)) setUkuran(v.ukuran);
    } catch {}
  }, []);
  useEffect(() => {
    if (profil) setD((x) => ({ ...x, usaha: x.usaha || profil.nama_usaha || "", wa: x.wa || profil.whatsapp || "" }));
  }, [profil]);
  useEffect(() => {
    try {
      localStorage.setItem(LS, JSON.stringify({ usaha: d.usaha, alamat: d.alamat, wa: d.wa, pirt: d.pirt, tema, ukuran }));
    } catch {}
  }, [d.usaha, d.alamat, d.wa, d.pirt, tema, ukuran]);

  useEffect(() => {
    if (!user) return;
    ambil((sb) => sb.from("hpp").select("id,nama,items,satuan").order("updated_at", { ascending: false }))
      .then((data) => {
        const list = (data as HppRingkas[]) ?? [];
        setHppList(list);
        setHppId((id) => id || list[0]?.id || "");
      })
      .catch((e) => laporGalat(e, "label:muat-hpp"));
  }, [user]);

  // Isi otomatis dari resep yang dipilih
  useEffect(() => {
    const pakai = (nama: string, bahan: { nama: string; jumlah: number; satuan: string }[], kat: Kategori, nonHalal: boolean) => {
      const k = komposisi(bahan);
      const simpan = SIMPAN_AWAL[kat];
      setKategori(kat);
      set({ produk: nama, komposisi: k.join(", "), alergen: alergen(k).join(", "), nonHalal, simpan, hari: UMUR_SIMPAN[kat][simpan] });
    };
    if (sumber === "resep") {
      const r = resep.find((x) => x.slug === slug);
      if (r) pakai(r.nama, r.bahan, r.kategori, r.nonHalal);
    } else if (sumber === "hpp") {
      const h = hppList.find((x) => x.id === hppId);
      if (h) pakai(h.nama, h.items.filter((i) => i.jenis === "bahan" && i.nama.trim()).map((i) => ({ nama: i.nama, jumlah: i.pakai, satuan: i.satuan })), "jajanan-gurih", false);
    }
  }, [sumber, slug, resep, hppList, hppId]);

  const uk = UKURAN_LABEL.find((x) => x.k === ukuran)!;
  const t = TEMA[tema];
  const a4 = muatA4(uk.w, uk.h);

  // Pratinjau diperkecil supaya pas lebar layar
  const wadah = useRef<HTMLDivElement>(null);
  const [lebar, setLebar] = useState(340);
  useEffect(() => {
    const ob = new ResizeObserver(([e]) => setLebar(e.contentRect.width));
    if (wadah.current) ob.observe(wadah.current);
    return () => ob.disconnect();
  }, []);
  const W = uk.w * PX_PER_MM, H = uk.h * PX_PER_MM;
  const skala = Math.min(lebar / W, 360 / H);

  const satu = useRef<HTMLDivElement>(null);
  const lembar = useRef<HTMLDivElement>(null);
  const [tampilLembar, setTampilLembar] = useState(false);

  const unduh = async (jenis: "satu" | "a4") => {
    setErr("");
    setProses(jenis);
    try {
      if (jenis === "a4") {
        setTampilLembar(true);
        await new Promise((r) => setTimeout(r, 400)); // tunggu label di lembar selesai menyesuaikan huruf
      }
      const el = jenis === "a4" ? lembar.current : satu.current;
      if (!el) throw new Error("pratinjau belum siap");
      const ukuranPx = jenis === "a4" ? { width: 210 * PX_PER_MM, height: 297 * PX_PER_MM } : { width: W, height: H };
      const url = await toPng(el, { ...ukuranPx, pixelRatio: 1, cacheBust: true, backgroundColor: "#ffffff" });
      const a = document.createElement("a");
      a.href = url;
      a.download = `label-${(d.produk || "produk").replace(/\s+/g, "-").toLowerCase()}-${jenis === "a4" ? "a4" : ukuran}.png`;
      a.click();
    } catch (e) {
      setErr("Gagal membuat gambar: " + (e as Error).message);
    }
    setTampilLembar(false);
    setProses("");
  };

  const input = (k: keyof Isi, label: string, ph?: string, petunjuk?: string) => (
    <div>
      <label className="label" htmlFor={`lbl-${k}`}>{label}</label>
      <input id={`lbl-${k}`} className="input" value={d[k] as string} placeholder={ph} onChange={(e) => set({ [k]: e.target.value.slice(0, 160) } as Partial<Isi>)} />
      {petunjuk && <p className="mt-1 text-caption text-teks-3">{petunjuk}</p>}
    </div>
  );

  const batasHari = UMUR_SIMPAN[kategori][d.simpan];

  return (
    <main>
      <Header judul="Label Kemasan" kembali="/alat" />
      <p className="-mt-2 mb-4 text-sm text-teks-2">Label siap cetak berisi komposisi, tanggal produksi, kedaluwarsa, dan nomor P-IRT/halal. Cetak di kertas stiker, lalu tempel di kemasan.</p>

      <div className="dua-kolom lg:grid-rows-[auto_1fr]">
      <div>
      <div className="gulir-x -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Sumber resep">
        {([["resep", "Resep WarungSkill"], ["hpp", "Resep HPP saya"], ["tulis", "Isi sendiri"]] as const).map(([k, n]) => (
          <button key={k} role="tab" aria-selected={sumber === k} className={`chip ${sumber === k ? "chip-aktif" : ""}`} onClick={() => setSumber(k)}>{n}</button>
        ))}
      </div>
      {sumber === "resep" && (
        <select aria-label="Pilih resep" className="input mb-3" value={slug} onChange={(e) => setSlug(e.target.value)}>
          {resep.map((r) => <option key={r.slug} value={r.slug}>{r.nama}</option>)}
        </select>
      )}
      {sumber === "hpp" && (
        user && hppList.length ? (
          <select aria-label="Pilih resep HPP" className="input mb-3" value={hppId} onChange={(e) => setHppId(e.target.value)}>
            {hppList.map((h) => <option key={h.id} value={h.id}>{h.nama || "Tanpa nama"}</option>)}
          </select>
        ) : (
          <p className="mb-3 text-sm text-teks-2">{user ? "Belum ada hitungan HPP tersimpan." : "Masuk dulu untuk memakai resep HPP-mu."} Kamu tetap bisa mengisi label sendiri di bawah.</p>
        )
      )}

      </div>

      <div className="lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1">
      <div className="gulir-x -mx-4 mb-2 flex gap-2 overflow-x-auto px-4 pb-1">
        {UKURAN_LABEL.map((x) => <button key={x.k} className={`chip ${ukuran === x.k ? "chip-aktif" : ""}`} onClick={() => setUkuran(x.k)}>{x.n}</button>)}
      </div>

      <div ref={wadah} className="w-full">
        <div className="mx-auto overflow-hidden rounded-xl bg-[repeating-conic-gradient(#eee_0_25%,#fff_0_50%)] bg-[length:20px_20px] p-0 shadow-lembut" style={{ width: W * skala, height: H * skala }}>
          <div style={{ transform: `scale(${skala})`, transformOrigin: "top left", width: W, height: H }}>
            <div ref={satu}><Label d={d} t={t} w={uk.w} h={uk.h} /></div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-center gap-2">
        {TEMA.map((x, i) => (
          <button key={x.n} aria-label={`Warna ${x.n}`} onClick={() => setTema(i)} className={`size-11 shrink-0 rounded-full ring-offset-2 ${tema === i ? "ring-2 ring-tinta" : ""}`} style={{ background: x.bg }} />
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button className="tombol px-3 text-sm" onClick={() => unduh("satu")} disabled={!!proses}><Download size={18} />{proses === "satu" ? "Membuat..." : "Unduh 1 label"}</button>
        <button className="tombol-2 px-3 text-sm" onClick={() => unduh("a4")} disabled={!!proses}><FileImage size={18} />{proses === "a4" ? "Membuat..." : `Lembar A4 (${a4.total})`}</button>
      </div>
      <p className="mt-1 text-center text-caption text-teks-3">Cetak lembar A4 di ukuran asli (100%, tanpa “sesuaikan halaman”) supaya stiker berukuran {uk.n.split(" ").slice(1).join(" ")}.</p>
      {err && <div className="mt-2"><Kotak nada="bahaya">{err}</Kotak></div>}

      </div>

      <div className="lg:col-start-1">
      <section className="kartu mt-4 space-y-3 p-4">
        <h2 className="font-extrabold">Isi label</h2>
        {input("produk", "Nama produk", "mis. Cireng Isi Ayam Pedas")}
        <div>
          <label className="label" htmlFor="lbl-komposisi">Komposisi</label>
          <textarea id="lbl-komposisi" className="input min-h-24" value={d.komposisi} placeholder="Urutkan dari bahan terbanyak" onChange={(e) => set({ komposisi: e.target.value.slice(0, 600) })} />
          <p className="mt-1 text-caption text-teks-3">Diurutkan otomatis dari bahan terbanyak. Boleh diubah, mis. menambahkan merek.</p>
        </div>
        {input("alergen", "Mengandung alergen", "mis. telur, susu, gluten (gandum)", "Terisi otomatis dari komposisi. Periksa lagi sebelum cetak.")}
        <div className="grid grid-cols-2 gap-3">
          {input("berat", "Berat/isi bersih", "mis. 250 g / isi 10 pcs")}
          {input("batch", "Kode batch", "A")}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="lbl-tgl">Tanggal produksi</label>
            <input id="lbl-tgl" type="date" className="input" value={d.tglProduksi} onChange={(e) => e.target.value && set({ tglProduksi: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="lbl-simpan">Cara simpan</label>
            <select id="lbl-simpan" className="input" value={d.simpan} onChange={(e) => { const s = e.target.value as Simpan; set({ simpan: s, hari: UMUR_SIMPAN[kategori][s] || 1 }); }}>
              {(Object.keys(NAMA_SIMPAN) as Simpan[]).map((s) => <option key={s} value={s}>{NAMA_SIMPAN[s]}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="lbl-hari">Tahan berapa hari?</label>
          <NumInput id="lbl-hari" desimal={false} className="input" value={d.hari} onChange={(n) => set({ hari: Math.min(730, Math.round(n)) })} />
          <p className={`mt-1 text-caption ${batasHari === 0 || d.hari > batasHari ? "font-semibold text-bahaya" : "text-teks-3"}`}>
            {batasHari === 0
              ? `Jenis produk ini tidak disarankan disimpan di ${NAMA_SIMPAN[d.simpan].toLowerCase()}.`
              : d.hari > batasHari
                ? `Lebih lama dari perkiraan aman (${batasHari} hari). Pastikan sudah kamu uji sendiri.`
                : `Perkiraan aman tanpa pengawet: ±${batasHari} hari. Uji sendiri: simpan 1 sampel dan cek bau, rasa, dan jamur tiap hari.`}
          </p>
        </div>
        {input("usaha", "Nama usaha")}
        {input("alamat", "Alamat produksi", "mis. Jl. Melati 12, Sleman, DIY", "Wajib di label P-IRT: minimal kota/kabupaten.")}
        {input("wa", "Nomor WhatsApp", "0812xxxx")}
        {input("pirt", "Nomor P-IRT", "15 digit, mis. 2063374010123-27", d.pirt && !pirtValid(d.pirt) ? "Nomor P-IRT biasanya 15 digit. Cek lagi di sertifikat SPP-IRT." : "Kosongkan bila belum punya. Daftar SPP-IRT lewat OSS (oss.go.id).")}
        {d.nonHalal ? (
          <p className="rounded-xl bg-bahaya-50 px-3 py-2 text-sm font-semibold text-bahaya ring-1 ring-bahaya/20">Resep ini non-halal, jadi label wajib mencantumkan keterangan NON-HALAL.</p>
        ) : (
          input("halal", "Nomor sertifikat halal", "mis. ID31110000123450125", "Isi setelah sertifikat terbit. Logo halal resmi bisa diunduh dari BPJPH dan ditempel terpisah.")
        )}
      </section>

      <p className="mt-4 flex gap-2 rounded-xl bg-kertas px-3 py-2 text-caption text-teks-2">
        <Info size={16} className="shrink-0" aria-hidden />
        Isi label mengikuti unsur wajib label pangan IRT (BPOM No. 22/2018). Tanggal kedaluwarsa adalah perkiraan; kamu yang paling tahu daya tahan produkmu.
      </p>
      </div>
      </div>

      {/* Lembar A4 untuk dicetak: hanya dirender saat diunduh */}
      {tampilLembar && (
        <div aria-hidden style={{ position: "fixed", left: -99999, top: 0 }}>
          <div ref={lembar} style={{ width: 210 * PX_PER_MM, height: 297 * PX_PER_MM, background: "#fff", padding: 8 * PX_PER_MM, boxSizing: "border-box", display: "grid", gridTemplateColumns: `repeat(${a4.kol}, ${W}px)`, gridAutoRows: `${H}px`, gap: 3 * PX_PER_MM, alignContent: "start", justifyContent: "center" }}>
            {Array.from({ length: a4.total }, (_, i) => <Label key={i} d={d} t={t} w={uk.w} h={uk.h} />)}
          </div>
        </div>
      )}
    </main>
  );
}
