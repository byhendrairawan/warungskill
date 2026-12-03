"use client";
import { useEffect, useRef, useState } from "react";
import { toJpeg, toPng, getFontEmbedCSS } from "html-to-image";
import { Header } from "@/components/Nav";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { tanyaAI } from "@/lib/ai";
import type { Menu } from "@/lib/menu";
import { AMAN_STORY, FORMAT, GAYA, LABEL_WAKTU, TEMA, TUJUAN, buatCaption, rupiah, tulisOtomatis, type FormatK, type GayaK, type TujuanK } from "@/lib/promosi";
import { GAYA_UNTUK, Template, type IsiDesain } from "./Template";
import { Download, Sparkles, ImagePlus, Share2, Shuffle, Copy, Check, X } from "lucide-react";

export type FotoPilihan = { slug: string; nama: string; harga: number };

const KUNCI = "warungskill:desain:v2";
type KolomTulisan = "judul" | "subjudul" | "badge" | "ajakan";

function awal(foto: FotoPilihan[]): IsiDesain {
  const f = foto.find((x) => x.slug === "risol-mayo-sosis") ?? foto[0];
  const menu = f?.nama ?? "Risol Mayo";
  return {
    tujuan: "andalan", usaha: "Nama Usahamu", menu, harga: f ? String(f.harga) : "5000", hargaCoret: "", waktu: "", wa: "",
    ...tulisOtomatis("andalan", { menu, usaha: "Nama Usahamu" }),
    foto: f ? `/resep/${f.slug}.webp` : null, zoom: 1, posY: 50, daftar: [],
  };
}

const parseDaftar = (teks: string) =>
  teks.split("\n").map((b) => b.trim()).filter(Boolean).map((b) => {
    const m = b.match(/^(.*?)[\s]*[-–=:][\s]*(rp\s?)?([\d.,]+\s*(rb|k)?)\s*$/i);
    return m ? { nama: m[1].trim(), harga: m[3].trim() } : { nama: b, harga: "" };
  });

async function kecilkanFoto(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.88);
}

async function tungguGambar(el: HTMLElement) {
  await Promise.all(
    [...el.querySelectorAll("img")].map((i) =>
      i.complete ? i.decode().catch(() => {}) : new Promise((r) => { i.onload = i.onerror = () => r(null); })
    )
  );
  await document.fonts.ready;
}

function Salin({ teks, label }: { teks: string; label: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button className="tombol-2 w-full" onClick={() => { navigator.clipboard?.writeText(teks); setOk(true); setTimeout(() => setOk(false), 1500); }}>
      {ok ? <Check size={18} className="text-brand-600" /> : <Copy size={18} />}{ok ? "Tersalin" : label}
    </button>
  );
}

export default function Desain({ fotoResep }: { fotoResep: FotoPilihan[] }) {
  const { user, profil } = useAuth();
  const [menuList, setMenuList] = useState<Menu[]>([]);
  const [fmt, setFmt] = useState<FormatK>("feed");
  const [gaya, setGaya] = useState<GayaK>("foto");
  const [tema, setTema] = useState(0);
  const [d, setD] = useState<IsiDesain>(() => awal(fotoResep));
  const [daftarTeks, setDaftarTeks] = useState("");
  const [otomatis, setOtomatis] = useState(true);
  const [varian, setVarian] = useState(0);
  const [garisAman, setGarisAman] = useState(true);
  const [proses, setProses] = useState("");
  const [err, setErr] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const wadah = useRef<HTMLDivElement>(null);
  const fontCSS = useRef<string | null>(null);
  const [lebar, setLebar] = useState(340);
  const dimuat = useRef(false);

  // Pulihkan desain terakhir (kenyamanan saja; aman bila storage tidak tersedia)
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KUNCI) || "null");
      if (s?.d) {
        setD((x) => ({ ...x, ...s.d }));
        if (s.fmt) setFmt(s.fmt);
        if (s.gaya) setGaya(s.gaya);
        if (typeof s.tema === "number" && TEMA[s.tema]) setTema(s.tema);
        if (typeof s.daftarTeks === "string") setDaftarTeks(s.daftarTeks);
        if (typeof s.otomatis === "boolean") setOtomatis(s.otomatis);
      }
    } catch {}
    dimuat.current = true;
  }, []);
  useEffect(() => {
    if (!dimuat.current) return;
    const id = setTimeout(() => {
      try { localStorage.setItem(KUNCI, JSON.stringify({ d, fmt, gaya, tema, daftarTeks, otomatis })); } catch {}
    }, 400);
    return () => clearTimeout(id);
  }, [d, fmt, gaya, tema, daftarTeks, otomatis]);

  useEffect(() => {
    if (!profil) return;
    setD((x) => ({ ...x, usaha: x.usaha === "Nama Usahamu" && profil.nama_usaha ? profil.nama_usaha : x.usaha, wa: x.wa || profil.whatsapp || "" }));
  }, [profil]);
  useEffect(() => {
    if (!user) return;
    supabase().from("menu").select("*").order("urutan").order("created_at").then(({ data }) => {
      const m = (data as Menu[]) ?? [];
      setMenuList(m);
      if (m.length) setDaftarTeks((t) => t || m.map((i) => `${i.nama} - ${rupiah(Number(i.harga))}`).join("\n"));
    });
  }, [user]);
  useEffect(() => {
    const ob = new ResizeObserver(([e]) => setLebar(e.contentRect.width));
    if (wadah.current) ob.observe(wadah.current);
    return () => ob.disconnect();
  }, []);

  const f = FORMAT.find((x) => x.k === fmt)!;
  // Pratinjau tidak lebih tinggi dari ~540px agar kontrol tetap dekat di HP
  const lebarPratinjau = Math.min(lebar, (540 * f.w) / f.h);
  const skala = lebarPratinjau / f.w;
  const t = TEMA[tema];
  const pilihanGaya = GAYA_UNTUK[fmt];
  const gayaAktif = pilihanGaya.includes(gaya) ? gaya : pilihanGaya[0];
  const daftar = parseDaftar(daftarTeks);
  const isi: IsiDesain = { ...d, daftar };
  const labelWaktu = LABEL_WAKTU[d.tujuan];

  /** Ubah isi; selama tulisan masih otomatis, judul dkk ikut menyesuaikan. */
  const ubah = (patch: Partial<IsiDesain>, v = varian) => {
    setD((x) => {
      const n = { ...x, ...patch };
      if (!otomatis) return n;
      return { ...n, ...tulisOtomatis(n.tujuan, { menu: n.menu, usaha: n.usaha, waktu: n.waktu }, v) };
    });
  };
  const ubahTulisan = (k: KolomTulisan, v: string) => {
    setOtomatis(false);
    setD((x) => ({ ...x, [k]: v }));
  };
  const acak = () => {
    const v = varian + 1;
    setVarian(v);
    setOtomatis(true);
    setD((x) => ({ ...x, ...tulisOtomatis(x.tujuan, { menu: x.menu, usaha: x.usaha, waktu: x.waktu }, v) }));
  };
  const pilihTujuan = (k: TujuanK) => {
    setOtomatis(true);
    setVarian(0);
    setD((x) => ({ ...x, tujuan: k, ...tulisOtomatis(k, { menu: x.menu, usaha: x.usaha, waktu: x.waktu }, 0) }));
  };

  const isiAI = async () => {
    setErr("");
    setProses("ai");
    try {
      const r = await tanyaAI<{ judul: string; subjudul: string; ajakan: string; badge: string }>({ mode: "desain", menu: d.menu, harga: d.harga, promo: `${TUJUAN.find((x) => x.k === d.tujuan)?.n}. ${d.waktu}` });
      setOtomatis(false);
      setD((x) => ({ ...x, ...r }));
    } catch {
      setErr("Tulisan AI belum bisa dipakai sekarang. Tekan “Ganti tulisan” untuk pilihan kalimat siap pakai.");
    }
    setProses("");
  };

  const ekspor = async (bagikan = false) => {
    if (!ref.current) return;
    setErr("");
    setProses(bagikan ? "bagi" : "unduh");
    try {
      const el = ref.current;
      await tungguGambar(el);
      if (fontCSS.current === null) fontCSS.current = await getFontEmbedCSS(el).catch(() => "");
      const opsi = { width: f.w, height: f.h, pixelRatio: 1, fontEmbedCSS: fontCSS.current || undefined };
      const png = fmt === "stiker";
      const buat = () => (png ? toPng(el, opsi) : toJpeg(el, { ...opsi, quality: 0.92, backgroundColor: t.bg }));
      // Safari kadang melewatkan gambar pada percobaan pertama
      if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) await buat();
      const url = await buat();
      const nama = `${(d.usaha || "promo").trim().replace(/\s+/g, "-").toLowerCase()}-${d.tujuan}-${fmt}.${png ? "png" : "jpg"}`;
      if (bagikan && navigator.share) {
        const blob = await (await fetch(url)).blob();
        const file = new File([blob], nama, { type: blob.type });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: d.usaha }).catch(() => {});
          setProses("");
          return;
        }
      }
      const a = document.createElement("a");
      a.href = url;
      a.download = nama;
      a.click();
    } catch (e) {
      setErr("Gagal membuat gambar: " + (e as Error).message);
    }
    setProses("");
  };

  const pilihFoto = async (file: File) => {
    try { ubah({ foto: await kecilkanFoto(file), zoom: 1, posY: 50 }); } catch { setErr("Foto tidak bisa dibaca. Coba foto lain."); }
  };
  const pakaiMenu = (m: Menu) => ubah({ menu: m.nama, harga: String(m.harga), ...(m.foto_url ? { foto: m.foto_url, zoom: 1, posY: 50 } : {}) });
  const pakaiResep = (r: FotoPilihan) => ubah({ foto: `/resep/${r.slug}.webp`, zoom: 1, posY: 50, ...(d.menu === "" || fotoResep.some((x) => x.nama === d.menu) ? { menu: r.nama, harga: String(r.harga) } : {}) });

  const field = (k: "usaha" | "menu" | "harga" | "hargaCoret" | "waktu" | "wa", label: string, ph?: string, mode?: "numeric" | "tel") => (
    <div>
      <label className="label">{label}</label>
      <input className="input" inputMode={mode} value={d[k]} placeholder={ph} onChange={(e) => ubah({ [k]: e.target.value })} />
    </div>
  );
  const tulisan = (k: KolomTulisan, label: string) => (
    <div>
      <label className="label">{label}</label>
      <input className="input" value={d[k]} onChange={(e) => ubahTulisan(k, e.target.value)} />
    </div>
  );

  const caption = buatCaption({ ...d });

  return (
    <main>
      <Header judul="Desain Promosi" kembali="/alat" />

      <p className="label">Mau promosi apa?</p>
      <div className="gulir-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {TUJUAN.map((x) => <button key={x.k} className={`chip ${d.tujuan === x.k ? "chip-aktif" : ""}`} onClick={() => pilihTujuan(x.k)}>{x.n}</button>)}
      </div>

      <div className="gulir-x -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
        {FORMAT.map((x) => <button key={x.k} className={`chip ${fmt === x.k ? "chip-aktif" : ""}`} onClick={() => setFmt(x.k)}>{x.n}</button>)}
      </div>
      <p className="mt-1 text-xs text-tinta/65">{f.w}×{f.h} px · {f.ket}</p>

      <div ref={wadah} className="mt-2 w-full">
        <div className="relative mx-auto overflow-hidden rounded-2xl ring-1 ring-garis" style={{ width: lebarPratinjau, height: f.h * skala, background: fmt === "stiker" ? "repeating-conic-gradient(#eee 0 25%, #fff 0 50%) 0 0/20px 20px" : undefined }}>
          <div style={{ transform: `scale(${skala})`, transformOrigin: "top left", width: f.w, height: f.h }}>
            <div ref={ref}><Template k={fmt} gaya={gayaAktif} d={isi} t={t} /></div>
          </div>
          {fmt === "story" && garisAman && (
            <div className="pointer-events-none absolute inset-0 text-[10px] font-semibold text-white">
              <div className="absolute inset-x-0 top-0 flex items-end justify-center border-b border-dashed border-white/80 bg-black/25 pb-0.5" style={{ height: AMAN_STORY.atas * skala }}>tertutup nama akun</div>
              <div className="absolute inset-x-0 bottom-0 flex items-start justify-center border-t border-dashed border-white/80 bg-black/25 pt-0.5" style={{ height: AMAN_STORY.bawah * skala }}>tertutup kolom balas</div>
            </div>
          )}
        </div>
      </div>
      {fmt === "story" && (
        <label className="mt-2 flex items-center gap-2 text-xs text-tinta/70">
          <input type="checkbox" checked={garisAman} onChange={(e) => setGarisAman(e.target.checked)} /> Tampilkan area yang tertutup tampilan Story (tidak ikut terunduh)
        </label>
      )}

      {pilihanGaya.length > 1 && (
        <>
          <p className="label mt-3">Tata letak</p>
          <div className="gulir-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {GAYA.filter((g) => pilihanGaya.includes(g.k)).map((g) => <button key={g.k} className={`chip ${gayaAktif === g.k ? "chip-aktif" : ""}`} onClick={() => setGaya(g.k)}>{g.n}</button>)}
          </div>
        </>
      )}

      <p className="label mt-3">Warna</p>
      <div className="flex flex-wrap items-center gap-2">
        {TEMA.map((x, i) => (
          <button key={x.n} aria-label={`Warna ${x.n}`} title={x.n} onClick={() => setTema(i)} className={`size-10 rounded-full ring-1 ring-black/10 ring-offset-2 ${tema === i ? "ring-2 ring-tinta" : ""}`} style={{ background: `linear-gradient(135deg, ${x.bg} 58%, ${x.aksen} 58%)` }} />
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button className="tombol" onClick={() => ekspor(false)} disabled={!!proses}><Download size={18} />{proses === "unduh" ? "Membuat..." : "Unduh gambar"}</button>
        <button className="tombol-2" onClick={() => ekspor(true)} disabled={!!proses}><Share2 size={18} />{proses === "bagi" ? "Membuat..." : "Bagikan"}</button>
      </div>
      {err && <p className="mt-2 text-center text-sm text-cabai-500">{err}</p>}

      <section className="kartu mt-4 space-y-3 p-4">
        <h2 className="font-extrabold">Menu & harga</h2>
        {menuList.length > 0 && (
          <div>
            <p className="label">Ambil dari menu jualanmu</p>
            <div className="gulir-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {menuList.map((m) => <button key={m.id} className={`chip ${d.menu === m.nama ? "chip-aktif" : ""}`} onClick={() => pakaiMenu(m)}>{m.nama}</button>)}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          {field("menu", "Nama menu")}
          {field("harga", "Harga", "15000", "numeric")}
        </div>
        {d.tujuan === "promo" && field("hargaCoret", "Harga normal (dicoret)", "20000", "numeric")}
        {labelWaktu && field("waktu", labelWaktu.label, labelWaktu.ph)}
      </section>

      <section className="kartu mt-4 space-y-3 p-4">
        <h2 className="font-extrabold">Foto makanan</h2>
        <p className="text-xs text-tinta/70">Foto yang terang dan dekat bikin orang lapar. Pakai fotomu sendiri atau pinjam foto resep.</p>
        <div className="gulir-x -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <label className="grid size-20 shrink-0 cursor-pointer place-items-center rounded-xl bg-white text-center text-[11px] font-semibold text-tinta/70 ring-1 ring-garis">
            <span className="flex flex-col items-center gap-1"><ImagePlus size={20} />Fotoku</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && pilihFoto(e.target.files[0])} />
          </label>
          {fotoResep.map((r) => {
            const src = `/resep/${r.slug}.webp`;
            return (
              <button key={r.slug} aria-label={r.nama} title={r.nama} onClick={() => pakaiResep(r)} className={`size-20 shrink-0 overflow-hidden rounded-xl ring-offset-2 ${d.foto === src ? "ring-2 ring-tinta" : "ring-1 ring-garis"}`}>
                <img src={`/resep/kecil/${r.slug}.webp`} onError={(e) => { e.currentTarget.src = src; }} alt="" className="size-full object-cover" loading="lazy" />
              </button>
            );
          })}
        </div>
        {d.foto && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Perbesar</label>
                <input type="range" min={1} max={2.2} step={0.05} value={d.zoom} onChange={(e) => setD({ ...d, zoom: Number(e.target.value) })} className="w-full accent-brand-600" />
              </div>
              <div>
                <label className="label">Geser atas–bawah</label>
                <input type="range" min={0} max={100} step={1} value={d.posY} onChange={(e) => setD({ ...d, posY: Number(e.target.value) })} className="w-full accent-brand-600" />
              </div>
            </div>
            <button className="flex items-center gap-1 text-sm text-cabai-600" onClick={() => setD({ ...d, foto: null })}><X size={16} />Tanpa foto</button>
          </>
        )}
      </section>

      <section className="kartu mt-4 space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-extrabold">Tulisan</h2>
          <button className="chip" onClick={acak}><Shuffle size={16} />Ganti tulisan</button>
        </div>
        {tulisan("judul", "Judul besar")}
        {tulisan("subjudul", "Kalimat pendukung")}
        <div className="grid grid-cols-2 gap-3">
          {tulisan("badge", "Label")}
          {tulisan("ajakan", "Ajakan")}
        </div>
        <p className="text-xs text-tinta/65">Tips: judul maksimal 4 kata, satu pesan per desain. Harga & nomor WA harus terbaca dari jauh.</p>
        {user && (
          <button className="flex items-center gap-1 text-sm font-semibold text-tinta/70" onClick={isiAI} disabled={!!proses}>
            <Sparkles size={16} className="text-kunyit-500" />{proses === "ai" ? "Menulis..." : "Coba tulis pakai AI"}
          </button>
        )}
      </section>

      {(gayaAktif === "menu" || fmt === "brosur") && (
        <section className="kartu mt-4 space-y-2 p-4">
          <h2 className="font-extrabold">Daftar menu</h2>
          <p className="text-xs text-tinta/70">Satu menu per baris, tulis harga setelah tanda strip. Contoh: Risol Mayo - 5000</p>
          <textarea className="input min-h-36 font-medium" value={daftarTeks} placeholder={"Risol Mayo - 5000\nCireng Isi - 3000\nEs Teh Jumbo - 4000"} onChange={(e) => setDaftarTeks(e.target.value)} />
        </section>
      )}

      <section className="kartu mt-4 space-y-3 p-4">
        <h2 className="font-extrabold">Kontak</h2>
        {field("usaha", "Nama usaha")}
        {field("wa", "Nomor WhatsApp", "0812-3456-7890", "tel")}
      </section>

      <section className="kartu mt-4 space-y-3 p-4">
        <h2 className="font-extrabold">Caption siap posting</h2>
        <p className="whitespace-pre-wrap rounded-xl bg-krem p-3 text-sm">{caption}</p>
        <Salin teks={caption} label="Salin caption" />
      </section>
    </main>
  );
}
