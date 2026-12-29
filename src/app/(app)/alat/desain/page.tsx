"use client";
import { Kotak } from "@/components/dasar";
import { laporGalat } from "@/lib/lapor";
import { useEffect, useMemo, useRef, useState } from "react";
import { renderSVG } from "uqr";
import { Header } from "@/components/Nav";
import { useToast } from "@/components/Umpan";
import { LembarBawah } from "@/components/ui";
import { fotoResep } from "@/data/foto-resep";
import { GAGAL_SALIN } from "@/components/Salin";
import { salinTeks } from "@/lib/salin";
import { useAuth } from "@/components/AuthProvider";
import { db } from "@/lib/db";
import { tanyaAI } from "@/lib/ai";
import type { Menu } from "@/lib/menu";
import {
  FOTO_AWAL, INFO_JENIS, NAMA_TEMPLATE, TUJUAN, angkaRupiah, buatCaption, cekDesain, hitungPaket, jumlahKalimat, kalimat, linkWA, nomorWA, pesanPesan, rupiah, tanggalNanti,
  type Desain, type Item, type TujuanK,
} from "@/lib/promosi";
import { FORMAT, TEMA, Template, type FormatK } from "./Template";
import { bricolage, caveat } from "./huruf";
import { Check, Copy, Download, ImagePlus, Images, Lightbulb, Plus, QrCode, RefreshCw, Share2, Store, Trash2, X } from "lucide-react";

const KUNCI_DRAF = "ws_desain_draf";
const KUNCI_MEREK = "ws_merek";
type Merek = Pick<Desain, "usaha" | "wa" | "ig" | "lokasi" | "logo"> & { tema: number };

const contoh: Item = { nama: "Risol Mayo", harga: 5000, foto: fotoResep("risol-mayo-sosis"), emoji: "🌯" };

function awal(): Desain {
  return {
    tujuan: "andalan", usaha: "Nama Usahamu", wa: "", ig: "", lokasi: "", logo: null,
    ...kalimat("andalan", 0, contoh.nama, ""),
    item: [contoh], hargaNormal: 6500, hargaPaket: 0,
    poTutup: tanggalNanti(3), poAmbil: tanggalNanti(5), kuota: "Hanya 50 porsi",
    testimoni: "", pemberi: "", infoJenis: "buka", infoTanggal: tanggalNanti(1), jam: "08.00–20.00",
    foto: FOTO_AWAL, qr: false,
  };
}

const baca = <T,>(k: string): T | null => {
  try {
    const s = localStorage.getItem(k);
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
};
const simpan = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false; // penyimpanan penuh (foto besar)
  }
};

/** Perkecil foto sebelum dipakai: hemat memori HP dan ekspor lebih cepat. */
async function kecilkan(file: Blob, maks: number, tipe: "image/jpeg" | "image/png" = "image/jpeg"): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maks / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL(tipe, 0.86);
}

const keItem = (m: Menu): Item => ({ nama: m.nama, harga: Number(m.harga) || 0, foto: m.foto_url, emoji: m.emoji || "🍽️" });
const bulat = (n: number, ke = 500) => Math.round(n / ke) * ke;

function Salin({ teks, label = "Salin" }: { teks: string; label?: string }) {
  const toast = useToast();
  const [ok, setOk] = useState(false);
  const salin = async () => {
    if (!(await salinTeks(teks))) return toast(GAGAL_SALIN, { jenis: "galat" });
    setOk(true);
    setTimeout(() => setOk(false), 1500);
  };
  return (
    <button type="button" className="tombol-2 min-h-11 px-4 py-2 text-sm" onClick={salin}>
      {ok ? <Check size={16} className="text-sukses" /> : <Copy size={16} />}{ok ? "Tersalin" : label}
    </button>
  );
}

function Pratinjau({ fmt, lebar, children }: { fmt: FormatK; lebar: number; children: React.ReactNode }) {
  const f = FORMAT.find((x) => x.k === fmt)!;
  const k = lebar / f.w;
  return (
    <div className="overflow-hidden" style={{ width: lebar, height: f.h * k }}>
      <div style={{ transform: `scale(${k})`, transformOrigin: "top left", width: f.w, height: f.h }}>{children}</div>
    </div>
  );
}

export default function Desain() {
  const { user, profil } = useAuth();
  const [d, setD] = useState<Desain>(awal);
  const [tpl, setTpl] = useState("sorot");
  const [fmt, setFmt] = useState<FormatK>("feed");
  const [tema, setTema] = useState(0);
  const [kalimatKe, setKalimatKe] = useState(0);
  const [menuList, setMenuList] = useState<Menu[]>([]);
  const [proses, setProses] = useState("");
  const [pesan, setPesan] = useState("");
  const [err, setErr] = useState("");
  const [bukaMerek, setBukaMerek] = useState(false);
  const [semua, setSemua] = useState(false);
  const [siap, setSiap] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const refSemua = useRef<Record<string, HTMLDivElement | null>>({});
  const wadah = useRef<HTMLDivElement>(null);
  const [lebar, setLebar] = useState(340);
  const [tinggiLayar, setTinggiLayar] = useState(800);

  // Muat draf & profil merek yang tersimpan di HP ini
  useEffect(() => {
    const draf = baca<{ d: Desain; tpl: string; fmt: FormatK; tema: number }>(KUNCI_DRAF);
    const merek = baca<Merek>(KUNCI_MEREK);
    if (draf?.d?.item?.length) {
      setD({ ...awal(), ...draf.d, foto: { ...FOTO_AWAL, ...draf.d.foto } });
      if (draf.tpl) setTpl(draf.tpl);
      if (FORMAT.some((x) => x.k === draf.fmt)) setFmt(draf.fmt);
      if (typeof draf.tema === "number" && TEMA[draf.tema]) setTema(draf.tema);
    } else if (merek) {
      setD((x) => ({ ...x, usaha: merek.usaha || x.usaha, wa: merek.wa, ig: merek.ig, lokasi: merek.lokasi, logo: merek.logo }));
      if (TEMA[merek.tema]) setTema(merek.tema);
    }
    setSiap(true);
  }, []);

  // Profil akun mengisi yang masih kosong
  useEffect(() => {
    if (!profil || !siap) return;
    setD((x) => ({
      ...x,
      usaha: x.usaha && x.usaha !== "Nama Usahamu" ? x.usaha : profil.nama_usaha || x.usaha,
      wa: x.wa || profil.whatsapp || "",
      lokasi: x.lokasi || profil.kota || "",
    }));
  }, [profil, siap]);

  // Unduh pustaka pembuat gambar di belakang layar setelah halaman tampil, jadi tombol simpan tetap cepat
  useEffect(() => {
    const t = setTimeout(() => void import("html-to-image").catch(() => {}), 2500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!user) return;
    db()
      .then((sb) => sb.from("menu").select("*").order("urutan").order("created_at"))
      .then(({ data, error }) => {
        if (error) return void laporGalat(error, "desain:muat-menu");
        setMenuList((data as Menu[]) ?? []);
      })
      .catch((e) => laporGalat(e, "desain:muat-menu"));
  }, [user]);

  // Simpan draf otomatis (tanpa foto bila memori penuh)
  useEffect(() => {
    if (!siap) return;
    const t = setTimeout(() => {
      const isi = { d, tpl, fmt, tema };
      if (!simpan(KUNCI_DRAF, isi)) simpan(KUNCI_DRAF, { ...isi, d: { ...d, logo: null, item: d.item.map((i) => ({ ...i, foto: i.foto?.startsWith("data:") ? null : i.foto })) } });
    }, 600);
    return () => clearTimeout(t);
  }, [d, tpl, fmt, tema, siap]);

  useEffect(() => {
    const ob = new ResizeObserver(([e]) => setLebar(e.contentRect.width));
    if (wadah.current) ob.observe(wadah.current);
    const ukur = () => setTinggiLayar(window.innerHeight);
    ukur();
    window.addEventListener("resize", ukur);
    return () => {
      ob.disconnect();
      window.removeEventListener("resize", ukur);
    };
  }, []);

  const f = FORMAT.find((x) => x.k === fmt)!;
  const t = TEMA[tema];
  const tujuan = TUJUAN.find((x) => x.k === d.tujuan)!;
  const daftar = useMemo(() => menuList.map(keItem), [menuList]);
  const urlQR = d.qr ? linkWA(d.wa, pesanPesan(d)) : "";
  const qr = useMemo(() => (urlQR ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(renderSVG(urlQR, { border: 1 })) : null), [urlQR]);
  const caption = useMemo(() => buatCaption(d), [d]);
  const saran = useMemo(() => cekDesain(d), [d]);
  const tataKhusus = fmt === "papan" || fmt === "spanduk" || fmt === "stiker";
  const lebarPratinjau = Math.min(lebar, Math.max(240, (tinggiLayar * 0.62 * f.w) / f.h));
  const urutTpl = [...tujuan.template, ...Object.keys(NAMA_TEMPLATE).filter((k) => !tujuan.template.includes(k))];
  const multi = d.tujuan === "hariini" || d.tujuan === "paket";
  const ubah = (x: Partial<Desain>) => setD((v) => ({ ...v, ...x }));
  const ubahItem = (i: number, x: Partial<Item>) => setD((v) => ({ ...v, item: v.item.map((it, k) => (k === i ? { ...it, ...x } : it)) }));

  /** Foto menu dari Supabase diubah ke data URL agar ikut terekspor ke PNG. */
  const amankanFoto = async (url: string | null, nama: string) => {
    if (!url || url.startsWith("data:") || url.startsWith("/")) return;
    try {
      const data = await kecilkan(await (await fetch(url)).blob(), 1400);
      setD((v) => ({ ...v, item: v.item.map((it) => (it.nama === nama && it.foto === url ? { ...it, foto: data } : it)) }));
    } catch (e) {
      laporGalat(e, "desain:foto-menu");
    }
  };

  const pilihTujuan = (k: TujuanK) => {
    const tj = TUJUAN.find((x) => x.k === k)!;
    setKalimatKe(0);
    setTpl(tj.template[0]);
    setD((v) => {
      let item = v.item.filter((i) => i.nama);
      if (!item.length) item = [contoh];
      if ((k === "hariini" || k === "paket") && item.length < 2 && daftar.length > 1) item = daftar.slice(0, k === "paket" ? 3 : 5);
      if (!(k === "hariini" || k === "paket")) item = item.slice(0, 1);
      const total = item.reduce((s, i) => s + i.harga, 0);
      const m = item[0];
      return {
        ...v,
        tujuan: k,
        item,
        ...kalimat(k, 0, m.nama, v.usaha, v.infoJenis),
        hargaNormal: k === "promo" && !(v.hargaNormal > m.harga) ? bulat(m.harga * 1.25) : v.hargaNormal,
        hargaPaket: k === "paket" && !(v.hargaPaket > 0) ? Math.max(1000, Math.floor((total * 0.9) / 1000) * 1000) : v.hargaPaket,
      };
    });
    if (fmt === "papan" && !(k === "hariini" || k === "paket")) setFmt("feed");
  };

  const gantiKalimat = () => {
    const n = (kalimatKe + 1) % jumlahKalimat(d.tujuan);
    setKalimatKe(n);
    ubah(kalimat(d.tujuan, n, d.item[0]?.nama ?? "", d.usaha, d.infoJenis));
  };

  const pilihMenuUtama = (m: Menu) => {
    const it = keItem(m);
    setD((v) => ({
      ...v,
      item: [it],
      judul: v.judul.includes(v.item[0]?.nama || "\u0000") ? v.judul.replace(v.item[0].nama, it.nama) : v.judul,
      sub: v.sub.includes(v.item[0]?.nama || "\u0000") ? v.sub.replace(v.item[0].nama, it.nama) : v.sub,
      hargaNormal: v.tujuan === "promo" ? bulat(it.harga * 1.25) : v.hargaNormal,
      foto: FOTO_AWAL,
    }));
    amankanFoto(m.foto_url, m.nama);
  };

  const toggleMenu = (m: Menu) => {
    const ada = d.item.findIndex((i) => i.nama === m.nama);
    if (ada >= 0) {
      if (d.item.length > 1) setD((v) => ({ ...v, item: v.item.filter((_, k) => k !== ada) }));
      return;
    }
    setD((v) => ({ ...v, item: [...v.item.filter((i) => i.nama), keItem(m)].slice(0, 10) }));
    amankanFoto(m.foto_url, m.nama);
  };

  const isiAI = async () => {
    setErr("");
    setProses("ai");
    try {
      const m = d.item[0];
      const r = await tanyaAI<{ judul: string; subjudul: string; ajakan: string; badge: string }>({
        mode: "desain",
        menu: d.item.map((i) => i.nama).filter(Boolean).join(", ").slice(0, 140),
        harga: d.tujuan === "paket" ? rupiah(d.hargaPaket) : m?.harga ? rupiah(m.harga) : "",
        promo: `${tujuan.n}${d.tujuan === "promo" ? `, harga normal ${rupiah(d.hargaNormal)}` : ""}`,
      });
      ubah({ judul: r.judul, sub: r.subjudul, ajakan: r.ajakan, badge: r.badge });
    } catch (e) {
      setErr((e as Error).message);
    }
    setProses("");
  };

  const namaFile = (k: FormatK) => `${(d.usaha || "promo").replace(/[^\w-]+/g, "-").toLowerCase()}-${d.tujuan}-${k}.png`;
  const keFile = async (el: HTMLElement, k: FormatK) => {
    const ff = FORMAT.find((x) => x.k === k)!;
    // Pustaka pembuat gambar baru diunduh saat tombol simpan/bagikan ditekan
    const { toPng } = await import("html-to-image");
    const url = await toPng(el, { width: ff.w, height: ff.h, pixelRatio: 1, cacheBust: true });
    return new File([await (await fetch(url)).blob()], namaFile(k), { type: "image/png" });
  };
  const unduhFile = (file: File) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  const bagikanAtauUnduh = async (files: File[], bagikan: boolean) => {
    if (bagikan && navigator.share && navigator.canShare?.({ files })) {
      const tersalin = salinTeks(caption); // tanpa menunggu: menu bagikan harus dibuka langsung dari ketukan
      try {
        await navigator.share({ files, title: d.usaha, text: caption });
        setPesan((await tersalin) ? "Caption juga sudah disalin. Tinggal tempel saat posting." : "Gambar dibagikan. Salin captionnya di bawah bila perlu.");
      } catch (e) {
        if ((e as Error).name !== "AbortError") throw e;
      }
      return;
    }
    for (const file of files) {
      unduhFile(file);
      await new Promise((r) => setTimeout(r, 350));
    }
    setPesan(files.length > 1 ? `${files.length} gambar diunduh. Cek folder Unduhan.` : "Gambar diunduh. Cek folder Unduhan.");
  };

  const ekspor = async (bagikan: boolean) => {
    if (!ref.current) return;
    setErr("");
    setPesan("");
    setProses(bagikan ? "bagikan" : "unduh");
    try {
      await bagikanAtauUnduh([await keFile(ref.current, fmt)], bagikan);
    } catch (e) {
      setErr("Gagal membuat gambar: " + (e as Error).message);
      laporGalat(e, "desain:ekspor");
    }
    setProses("");
  };

  const SEMUA: FormatK[] = ["feed", "story", "kotak"];
  const eksporSemua = async () => {
    setErr("");
    setPesan("");
    setProses("semua");
    setSemua(true);
    try {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const files: File[] = [];
      for (const k of SEMUA) {
        const el = refSemua.current[k];
        if (el) files.push(await keFile(el, k));
      }
      await bagikanAtauUnduh(files, true);
    } catch (e) {
      setErr("Gagal membuat gambar: " + (e as Error).message);
      laporGalat(e, "desain:ekspor-semua");
    }
    setSemua(false);
    setProses("");
  };

  const pilihFoto = async (file: File) => {
    try {
      const url = await kecilkan(file, 1600);
      setD((v) => ({ ...v, item: v.item.length ? v.item.map((it, k) => (k === 0 ? { ...it, foto: url } : it)) : [{ ...contoh, foto: url }], foto: FOTO_AWAL }));
    } catch (e) {
      setErr("Foto tidak bisa dibuka. Coba foto lain.");
      laporGalat(e, "desain:pilih-foto");
    }
  };
  const pilihLogo = async (file: File) => {
    try {
      ubah({ logo: await kecilkan(file, 400, "image/png") });
    } catch {
      setErr("Logo tidak bisa dibuka. Coba gambar lain.");
    }
  };
  const simpanMerek = () => {
    simpan(KUNCI_MEREK, { usaha: d.usaha, wa: d.wa, ig: d.ig, lokasi: d.lokasi, logo: d.logo, tema } satisfies Merek);
    setBukaMerek(false);
    setPesan("Profil usaha disimpan. Otomatis terpakai di desain berikutnya.");
  };

  const teks = (k: keyof Desain, label: string, ph?: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label htmlFor={`ds-${String(k)}`} className="label">{label}</label>
      <input id={`ds-${String(k)}`} className="input" value={(d[k] as string) ?? ""} placeholder={ph} onChange={(e) => ubah({ [k]: e.target.value } as Partial<Desain>)} {...extra} />
    </div>
  );
  const uang = (label: string, nilai: number, ganti: (n: number) => void, id: string) => (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} className="input" inputMode="numeric" value={nilai ? nilai.toLocaleString("id-ID") : ""} placeholder="0" onChange={(e) => ganti(angkaRupiah(e.target.value))} />
    </div>
  );
  const m0 = d.item[0];
  const { total, hemat } = hitungPaket(d.item, d.hargaPaket);
  const thumbW = 92;

  return (
    <main className={`${bricolage.variable} ${caveat.variable}`}>
      <Header judul="Studio Promosi" kembali="/alat" kanan={
        <button type="button" onClick={() => setBukaMerek(true)} className="flex min-h-11 items-center gap-2 rounded-full bg-white py-1 pr-3 pl-1 max-[419px]:p-0 text-sm font-bold shadow-lembut" aria-label="Profil usaha">
          {d.logo ? <img src={d.logo} alt="" className="size-9 rounded-full object-cover" /> : <span className="grid size-11 place-items-center rounded-full bg-brand-100 text-brand-700"><Store size={18} /></span>}
          <span className="max-w-24 truncate max-[419px]:sr-only">{d.usaha && d.usaha !== "Nama Usahamu" ? d.usaha : "Profil usaha"}</span>
        </button>
      } />

      {/* 1. Tujuan promosi */}
      <section aria-labelledby="judul-tujuan">
        <h2 id="judul-tujuan" className="mb-2 text-sm font-extrabold">Mau promosi apa hari ini?</h2>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2" role="radiogroup" aria-label="Tujuan promosi">
          {TUJUAN.map((x) => (
            <button key={x.k} type="button" role="radio" aria-checked={d.tujuan === x.k} onClick={() => pilihTujuan(x.k)}
              className={`flex w-28 shrink-0 flex-col items-start gap-1 rounded-2xl p-3 text-left transition active:scale-95 ${d.tujuan === x.k ? "bg-brand-600 text-white" : "bg-white shadow-lembut"}`}>
              <span className="text-sm leading-tight font-extrabold">{x.n}</span>
              <span className={`text-caption leading-tight ${d.tujuan === x.k ? "text-white" : "text-teks-2"}`}>{x.d}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Layar lebar: pratinjau dan unduh menempel di kanan, isian di kiri. Template dan warna turun ke bawah tombol (order), supaya Unduh selalu terlihat */}
      <div className="dua-kolom lg:mt-2">
      <div className="kolom-kanan lg:flex lg:flex-col">
      {/* 2. Ukuran */}
      <div className="gulir-x -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-2" role="group" aria-label="Ukuran">
        {FORMAT.map((x) => (
          <button key={x.k} type="button" aria-pressed={fmt === x.k} className={`chip ${fmt === x.k ? "chip-aktif" : ""}`} onClick={() => setFmt(x.k)}>{x.n}</button>
        ))}
      </div>
      <p className="mb-2 text-caption text-teks-2">{f.ket} · {f.w}×{f.h} px{f.cetak ? " · siap cetak" : ""}</p>

      {/* 3. Pratinjau */}
      <div ref={wadah} className="w-full">
        <div className="mx-auto overflow-hidden rounded-2xl ring-1 ring-garis" style={{ width: lebarPratinjau, background: fmt === "stiker" ? "repeating-conic-gradient(#eee 0 25%, #fff 0 50%) 0 0/20px 20px" : undefined }}>
          <Pratinjau fmt={fmt} lebar={lebarPratinjau}>
            <div ref={ref}><Template tpl={tpl} fmt={fmt} d={d} t={t} qr={qr} daftar={daftar} /></div>
          </Pratinjau>
        </div>
      </div>

      {/* 4. Pilihan template (pratinjau mini dengan isi milikmu) */}
      {!tataKhusus && (
        <section aria-label="Pilih template" className="mt-3 lg:order-1">
          <div className="-mx-4 flex gap-2.5 overflow-x-auto px-4 pb-2">
            {urutTpl.map((k, i) => (
              <button key={k} type="button" aria-pressed={tpl === k} onClick={() => setTpl(k)} className="flex shrink-0 flex-col items-center gap-1 text-caption font-bold">
                <span className={`block overflow-hidden rounded-xl ring-offset-2 ${tpl === k ? "ring-2 ring-brand-600" : "ring-1 ring-black/10"}`}>
                  <Pratinjau fmt={fmt} lebar={thumbW}><Template tpl={k} fmt={fmt} d={d} t={t} qr={qr} daftar={daftar} /></Pratinjau>
                </span>
                <span className={i < tujuan.template.length ? "text-tinta" : "text-teks-3"}>{NAMA_TEMPLATE[k]}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 5. Warna */}
      <div className="-mx-4 mt-1 flex items-center gap-2 overflow-x-auto px-4 py-1 lg:order-1 lg:flex-wrap" role="radiogroup" aria-label="Warna">
        {TEMA.map((x, i) => (
          <button key={x.n} type="button" role="radio" aria-checked={tema === i} aria-label={x.n} onClick={() => setTema(i)} className={`size-11 shrink-0 rounded-full ring-offset-2 ${tema === i ? "ring-2 ring-tinta" : ""}`} style={{ background: `linear-gradient(135deg, ${x.bg} 58%, ${x.aksen} 58%)` }} />
        ))}
      </div>

      {/* Cek cepat */}
      {saran.length > 0 && (
        <details className="mt-3 rounded-2xl bg-peringatan-50 lg:order-1 px-4 py-3 text-sm">
          <summary className="flex cursor-pointer list-none items-center gap-2 font-bold"><Lightbulb size={16} className="text-peringatan" />{saran.length} hal yang perlu dicek</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-teks-2">{saran.map((s) => <li key={s}>{s}</li>)}</ul>
        </details>
      )}

      {/* 6. Aksi */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" className="tombol px-3" onClick={() => ekspor(false)} disabled={!!proses}><Download size={18} />{proses === "unduh" ? "Membuat..." : "Unduh PNG"}</button>
        <button type="button" className="tombol-2" onClick={() => ekspor(true)} disabled={!!proses}><Share2 size={18} />{proses === "bagikan" ? "Membuat..." : "Bagikan"}</button>
      </div>
      {!f.cetak && !tataKhusus && (
        <button type="button" className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-bold text-brand-700 active:bg-brand-50" onClick={eksporSemua} disabled={!!proses}>
          <Images size={18} />{proses === "semua" ? "Membuat 3 gambar..." : "Sekaligus 3 ukuran: Feed, Status WA, Kotak"}
        </button>
      )}
      <div aria-live="polite">
        {pesan && <p className="mt-2 rounded-xl bg-sukses-50 px-3 py-2 text-center text-sm font-semibold text-sukses">{pesan}</p>}
        {err && <div className="mt-2"><Kotak nada="bahaya">{err}</Kotak></div>}
      </div>

      </div>

      <div>
      {/* 7. Isi desain */}
      <section className="kartu mt-4 space-y-3 p-4" aria-labelledby="judul-isi">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="judul-isi" className="font-extrabold">Isi desain</h2>
          <div className="flex gap-2">
            <button type="button" className="flex min-h-11 items-center gap-1 rounded-full bg-kertas px-3 text-sm font-bold" onClick={gantiKalimat}><RefreshCw size={15} />Ganti kalimat</button>
            <button type="button" className="flex min-h-11 items-center gap-1 rounded-full bg-kertas px-3 text-sm font-bold disabled:opacity-50" onClick={isiAI} disabled={!!proses || !user} title={user ? undefined : "Masuk untuk memakai AI"}>
              {proses === "ai" ? "Menulis..." : "Tulis pakai AI"}
            </button>
          </div>
        </div>

        {/* Menu */}
        {menuList.length > 0 && (
          <div>
            <p className="label">{multi ? (d.tujuan === "paket" ? "Isi paket (pilih beberapa)" : "Menu yang ditampilkan (pilih beberapa)") : "Ambil dari menu jualanmu"}</p>
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {menuList.map((m) => {
                const aktif = multi ? d.item.some((i) => i.nama === m.nama) : m0?.nama === m.nama;
                return (
                  <button key={m.id} type="button" aria-pressed={aktif} onClick={() => (multi ? toggleMenu(m) : pilihMenuUtama(m))} className={`relative flex w-20 shrink-0 flex-col items-center gap-1 rounded-2xl p-1.5 text-center text-caption leading-tight font-bold ${aktif ? "bg-brand-100 ring-2 ring-brand-600" : "bg-kertas"}`}>
                    {m.foto_url ? <img src={m.foto_url} alt="" className="size-14 rounded-xl object-cover" loading="lazy" /> : <span className="grid size-14 place-items-center rounded-xl bg-white text-2xl">{m.emoji || m.nama[0]}</span>}
                    <span className="line-clamp-2">{m.nama}</span>
                    {aktif && multi && <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-brand-600 text-white"><Check size={12} /></span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {multi ? (
          <div className="space-y-2">
            {d.item.map((it, i) => (
              <div key={i} className="grid grid-cols-[1fr_7rem_2.75rem] items-end gap-2">
                <div>
                  <label htmlFor={`it-n-${i}`} className="sr-only">Nama menu {i + 1}</label>
                  <input id={`it-n-${i}`} className="input" value={it.nama} placeholder="Nama menu" onChange={(e) => ubahItem(i, { nama: e.target.value })} />
                </div>
                <div>
                  <label htmlFor={`it-h-${i}`} className="sr-only">Harga menu {i + 1}</label>
                  <input id={`it-h-${i}`} className="input" inputMode="numeric" value={it.harga ? it.harga.toLocaleString("id-ID") : ""} placeholder="Harga" onChange={(e) => ubahItem(i, { harga: angkaRupiah(e.target.value) })} />
                </div>
                <button type="button" aria-label={`Hapus ${it.nama || "menu"}`} className="grid size-11 place-items-center rounded-full text-bahaya active:bg-bahaya-50 disabled:opacity-30" disabled={d.item.length < 2} onClick={() => setD((v) => ({ ...v, item: v.item.filter((_, k) => k !== i) }))}><Trash2 size={18} /></button>
              </div>
            ))}
            {d.item.length < 10 && (
              <button type="button" className="flex min-h-11 items-center gap-1 text-sm font-bold text-brand-700" onClick={() => setD((v) => ({ ...v, item: [...v.item, { nama: "", harga: 0, foto: null, emoji: "🍽️" }] }))}><Plus size={16} />Tambah menu</button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-[1fr_7.5rem] gap-3">
            <div>
              <label htmlFor="ds-menu" className="label">Menu</label>
              <input id="ds-menu" className="input" value={m0?.nama ?? ""} onChange={(e) => ubahItem(0, { nama: e.target.value })} />
            </div>
            {uang(d.tujuan === "promo" ? "Harga promo" : "Harga", m0?.harga ?? 0, (n) => ubahItem(0, { harga: n }), "ds-harga")}
          </div>
        )}

        {d.tujuan === "promo" && (
          <>
            {uang("Harga normal (dicoret)", d.hargaNormal, (n) => ubah({ hargaNormal: n }), "ds-normal")}
          </>
        )}
        {d.tujuan === "paket" && (
          <div>
            {uang("Harga paket", d.hargaPaket, (n) => ubah({ hargaPaket: n }), "ds-paket")}
            <p className="mt-1 text-caption text-teks-2">Total harga satuan {rupiah(total)}{hemat ? ` · pembeli hemat ${rupiah(hemat)}` : " · harga paket sebaiknya di bawah total supaya terasa hemat"}</p>
          </div>
        )}
        {d.tujuan === "po" && (
          <div className="grid grid-cols-2 gap-3">
            {teks("poTutup", "PO ditutup", undefined, { type: "date" })}
            {teks("poAmbil", "Ambil / antar", undefined, { type: "date" })}
            <div className="col-span-2">{teks("kuota", "Kuota (opsional)", "Hanya 50 porsi")}</div>
          </div>
        )}
        {d.tujuan === "testimoni" && (
          <>
            <div>
              <label htmlFor="ds-testi" className="label">Ulasan pelanggan</label>
              <textarea id="ds-testi" className="input min-h-24" maxLength={220} value={d.testimoni} placeholder="Salin ulasan asli dari chat WA pembeli" onChange={(e) => ubah({ testimoni: e.target.value })} />
              <p className="mt-1 text-caption text-teks-2">Pakai ulasan asli dan minta izin pembeli dulu. Nama boleh disingkat, mis. “Bu R., Bekasi”.</p>
            </div>
            {teks("pemberi", "Nama pemberi ulasan", "Bu Rina, Bekasi")}
          </>
        )}
        {d.tujuan === "info" && (
          <>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Jenis info">
              {INFO_JENIS.map((x, i) => (
                <button key={x.k} type="button" role="radio" aria-checked={d.infoJenis === x.k} className={`chip ${d.infoJenis === x.k ? "chip-aktif" : "bg-kertas shadow-none"}`}
                  onClick={() => { setKalimatKe(i); ubah({ infoJenis: x.k, ...kalimat("info", i, m0?.nama ?? "", d.usaha) }); }}>{x.n}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              {teks("infoTanggal", "Tanggal", undefined, { type: "date" })}
              {teks("jam", "Jam", "08.00–20.00")}
            </div>
          </>
        )}

        {teks("judul", "Judul")}
        {teks("sub", "Kalimat pendukung")}
        <div className="grid grid-cols-2 gap-3">
          {teks("badge", "Label kecil")}
          {teks("ajakan", "Ajakan")}
        </div>
      </section>

      {/* 8. Foto */}
      {!multi && (
        <section className="kartu mt-4 space-y-3 p-4" aria-labelledby="judul-foto">
          <h2 id="judul-foto" className="font-extrabold">Foto makanan</h2>
          <label className="tombol-2 w-full cursor-pointer"><ImagePlus size={18} />{m0?.foto ? "Ganti foto" : "Pakai foto makananmu"}<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && pilihFoto(e.target.files[0])} /></label>
          {m0?.foto && (
            <>
              <div>
                <label htmlFor="ds-zoom" className="label">Perbesar</label>
                <input id="ds-zoom" type="range" min={1} max={2.5} step={0.05} value={d.foto.zoom} onChange={(e) => ubah({ foto: { ...d.foto, zoom: Number(e.target.value) } })} className="min-h-11 w-full accent-brand-600" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ds-x" className="label">Geser kiri–kanan</label>
                  <input id="ds-x" type="range" min={0} max={100} value={d.foto.x} onChange={(e) => ubah({ foto: { ...d.foto, x: Number(e.target.value) } })} className="min-h-11 w-full accent-brand-600" />
                </div>
                <div>
                  <label htmlFor="ds-y" className="label">Geser atas–bawah</label>
                  <input id="ds-y" type="range" min={0} max={100} value={d.foto.y} onChange={(e) => ubah({ foto: { ...d.foto, y: Number(e.target.value) } })} className="min-h-11 w-full accent-brand-600" />
                </div>
              </div>
              <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-semibold">
                <span>Cerahkan warna makanan<span className="block text-caption font-normal text-teks-2">Lebih terang & segar, seperti difoto di dekat jendela</span></span>
                <input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={d.foto.cerah} onChange={(e) => ubah({ foto: { ...d.foto, cerah: e.target.checked } })} />
              </label>
              <button type="button" className="min-h-11 w-full text-sm font-semibold text-bahaya" onClick={() => ubahItem(0, { foto: null })}>Hapus foto (pakai emoji)</button>
            </>
          )}
          {!m0?.foto && (
            <div>
              <label htmlFor="ds-emoji" className="label">Emoji pengganti foto</label>
              <input id="ds-emoji" className="input" value={m0?.emoji ?? ""} placeholder="🍽️" onChange={(e) => ubahItem(0, { emoji: e.target.value })} />
            </div>
          )}
        </section>
      )}

      {/* 9. Kontak & QR */}
      <section className="kartu mt-4 space-y-3 p-4" aria-labelledby="judul-kontak">
        <h2 id="judul-kontak" className="font-extrabold">Cara pesan</h2>
        <div className="grid grid-cols-2 gap-3">
          {teks("wa", "Nomor WhatsApp", "0812xxxx", { inputMode: "tel" })}
          {teks("ig", "Instagram", "@dapurmu")}
        </div>
        <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-semibold">
          <span className="relative flex min-w-0 items-center gap-2"><QrCode size={18} className="shrink-0" />Tambah QR “Scan untuk pesan”<span className="sr-only">: pembeli scan lalu langsung chat WA dengan pesan terisi</span></span>
          <input type="checkbox" className="size-5 shrink-0 accent-brand-600" checked={d.qr} disabled={!nomorWA(d.wa)} onChange={(e) => ubah({ qr: e.target.checked })} />
        </label>
        <p className="-mt-2 text-caption text-teks-2">{nomorWA(d.wa) ? "Cocok untuk brosur, spanduk, dan papan menu: pembeli scan lalu chat WA dengan pesan sudah terisi." : "Isi nomor WhatsApp dulu untuk memakai QR."}</p>
      </section>

      {/* 10. Caption */}
      <section className="kartu mt-4 space-y-3 p-4" aria-labelledby="judul-caption">
        <div className="flex items-center justify-between gap-2">
          <h2 id="judul-caption" className="font-extrabold">Caption siap posting</h2>
          <Salin teks={caption} />
        </div>
        <pre tabIndex={0} aria-label="Caption" className="max-h-60 overflow-y-auto rounded-xl bg-kertas p-3 font-sans text-sm whitespace-pre-wrap">{caption}</pre>
        <p className="text-caption text-teks-2">Ikut berubah saat isi desain diubah. Tombol Bagikan juga menyalin caption ini otomatis.</p>
      </section>

      </div>
      </div>

      {/* Render tersembunyi untuk ekspor 3 ukuran sekaligus */}
      {semua && (
        <div aria-hidden style={{ position: "fixed", left: -99999, top: 0, pointerEvents: "none" }}>
          {SEMUA.map((k) => (
            <div key={k} ref={(el) => { refSemua.current[k] = el; }}><Template tpl={tpl} fmt={k} d={d} t={t} qr={qr} daftar={daftar} /></div>
          ))}
        </div>
      )}

      <LembarBawah buka={bukaMerek} tutup={() => setBukaMerek(false)} judul="Profil usaha" kaki={<button type="button" className="tombol w-full" onClick={simpanMerek}>Simpan profil</button>}>
        <p className="mb-3 text-sm text-teks-2">Disimpan di HP ini dan otomatis muncul di semua desain.</p>
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            {d.logo ? <img src={d.logo} alt="Logo" className="size-16 rounded-full bg-white object-cover shadow-lembut" /> : <span className="grid size-16 place-items-center rounded-full bg-white text-teks-3 shadow-lembut"><Store size={26} /></span>}
            <label className="tombol-2 min-h-11 cursor-pointer px-4 text-sm">{d.logo ? "Ganti logo" : "Unggah logo"}<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && pilihLogo(e.target.files[0])} /></label>
            {d.logo && <button type="button" aria-label="Hapus logo" className="grid size-11 place-items-center rounded-full text-bahaya" onClick={() => ubah({ logo: null })}><X size={18} /></button>}
          </div>
          {teks("usaha", "Nama usaha")}
          <div className="grid grid-cols-2 gap-3">
            {teks("wa", "WhatsApp", "0812xxxx", { inputMode: "tel" })}
            {teks("ig", "Instagram", "@dapurmu")}
          </div>
          {teks("lokasi", "Lokasi / area antar", "Cibubur, Bekasi")}
          <div>
            <p className="label">Warna khas usahamu</p>
            <div className="flex flex-wrap gap-2">
              {TEMA.map((x, i) => (
                <button key={x.n} type="button" aria-label={x.n} aria-pressed={tema === i} onClick={() => setTema(i)} className={`size-11 rounded-full ring-offset-2 ${tema === i ? "ring-2 ring-tinta" : ""}`} style={{ background: `linear-gradient(135deg, ${x.bg} 58%, ${x.aksen} 58%)` }} />
              ))}
            </div>
          </div>
        </div>
      </LembarBawah>
    </main>
  );
}
