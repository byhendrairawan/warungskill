"use client";
import { laporGalat } from "@/lib/lapor";
import { useEffect, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Header } from "@/components/Nav";
import { fotoResep } from "@/data/foto-resep";
import { useAuth } from "@/components/AuthProvider";
import { supabase } from "@/lib/supabase";
import { tanyaAI } from "@/lib/ai";
import type { Menu } from "@/lib/menu";
import { Download, Sparkles, ImagePlus, Share2 } from "lucide-react";

type Data = {
  usaha: string;
  menu: string;
  harga: string;
  wa: string;
  judul: string;
  subjudul: string;
  ajakan: string;
  badge: string;
  foto: string | null;
  emoji: string;
  daftar: { nama: string; harga: string }[];
  hargaCoret: string; // harga normal sebelum promo
  testimoni: string;
  pemberi: string; // nama pemberi testimoni
};

const GAYA = [
  { k: "klasik", n: "Klasik" },
  { k: "foto", n: "Foto penuh" },
  { k: "promo", n: "Promo coret" },
  { k: "testimoni", n: "Testimoni" },
] as const;
type GayaK = (typeof GAYA)[number]["k"];

const TEMA = [
  { n: "Daun", bg: "#1F7A4D", fg: "#FFFFFF", aksen: "#FFC83D", lembut: "#ECF7F0" },
  { n: "Cabai", bg: "#D7263D", fg: "#FFFFFF", aksen: "#FFE066", lembut: "#FFF0F1" },
  { n: "Kunyit", bg: "#F5B400", fg: "#2B1B00", aksen: "#D7263D", lembut: "#FFF8E1" },
  { n: "Cokelat", bg: "#5B3A29", fg: "#FFF8EE", aksen: "#F4A261", lembut: "#F8EFE7" },
  { n: "Ungu", bg: "#5B3CC4", fg: "#FFFFFF", aksen: "#FFD23F", lembut: "#F1EDFF" },
  { n: "Arang", bg: "#1E1B18", fg: "#FFF8EE", aksen: "#F4B63F", lembut: "#F5EFE6" },
  { n: "Oranye", bg: "#C94A0A", fg: "#FFFFFF", aksen: "#FFE08A", lembut: "#FFF4EC" },
  { n: "Pastel", bg: "#F9D8D6", fg: "#3B1F1E", aksen: "#C2414B", lembut: "#FFF5F4" },
];
type Tema = (typeof TEMA)[number];

const FORMAT = [
  { k: "post", n: "Postingan IG", w: 1080, h: 1080 },
  { k: "feed", n: "Feed 4:5", w: 1080, h: 1350 },
  { k: "story", n: "Status WA / Story", w: 1080, h: 1920 },
  { k: "brosur", n: "Brosur Menu", w: 1240, h: 1754 },
  { k: "papan", n: "Papan Menu", w: 1920, h: 1080 },
  { k: "spanduk", n: "Spanduk Gerobak", w: 2400, h: 800 },
  { k: "stiker", n: "Stiker Label", w: 800, h: 800 },
] as const;
type FormatK = (typeof FORMAT)[number]["k"];

const font = "var(--font-jakarta), system-ui, sans-serif";

function Visual({ d, t, ukuran }: { d: Data; t: Tema; ukuran: number }) {
  const s = ukuran;
  return d.foto ? (
    <img src={d.foto} alt="" style={{ width: s, height: s, objectFit: "cover", borderRadius: s * 0.08, border: `${s * 0.025}px solid ${t.fg}` }} />
  ) : (
    <div style={{ width: s, height: s, borderRadius: "50%", background: t.lembut, display: "grid", placeItems: "center", fontSize: s * 0.55, lineHeight: 1 }}>{d.emoji}</div>
  );
}

function Badge({ teks, t, size }: { teks: string; t: Tema; size: number }) {
  if (!teks) return null;
  return <span style={{ display: "inline-block", background: t.aksen, color: t.bg === "#F5B400" ? "#fff" : "#1d1d1d", fontWeight: 800, fontSize: size, padding: `${size * 0.3}px ${size * 0.8}px`, borderRadius: 999, textTransform: "uppercase", letterSpacing: 1 }}>{teks}</span>;
}

function WA({ wa, size }: { wa: string; t?: Tema; size: number }) {
  if (!wa) return null;
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: size * 0.4, background: "#25D366", color: "#fff", fontWeight: 800, fontSize: size, padding: `${size * 0.45}px ${size * 0.9}px`, borderRadius: size * 0.6 }}>
      <svg width={size * 1.2} height={size * 1.2} viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6-.3.3c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.2.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4Z" /></svg>
      {wa}
    </div>
  );
}

/** Gaya tambahan untuk postingan/feed/story: foto penuh, promo harga coret, testimoni pelanggan */
function TemplateGaya({ k, d, t, gaya }: { k: FormatK; d: Data; t: Tema; gaya: Exclude<GayaK, "klasik"> }) {
  const f = FORMAT.find((x) => x.k === k)!;
  const s = f.w / 1080; // skala huruf
  const tinggi = f.h / f.w;
  const base: React.CSSProperties = { width: f.w, height: f.h, fontFamily: font, position: "relative", overflow: "hidden", boxSizing: "border-box", color: t.fg, background: t.bg };
  const foto = d.foto ? <img src={d.foto} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : null;

  if (gaya === "foto") {
    return (
      <div style={{ ...base, color: "#fff" }}>
        {foto ?? <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: 420 * s, background: t.lembut }}>{d.emoji}</div>}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,.15) 50%, rgba(0,0,0,.85) 100%)" }} />
        <p style={{ position: "absolute", top: 60 * s, left: 70 * s, right: 70 * s, margin: 0, fontSize: 40 * s, fontWeight: 800 }}>{d.usaha}</p>
        {d.badge && <span style={{ position: "absolute", top: 54 * s, right: 70 * s, background: t.aksen, color: "#1d1d1d", fontWeight: 800, fontSize: 30 * s, padding: `${10 * s}px ${26 * s}px`, borderRadius: 999 }}>{d.badge}</span>}
        <div style={{ position: "absolute", left: 70 * s, right: 70 * s, bottom: (tinggi > 1.5 ? 140 : 70) * s, display: "flex", flexDirection: "column", gap: 18 * s }}>
          <h1 style={{ fontSize: (tinggi > 1.5 ? 120 : 100) * s, fontWeight: 800, lineHeight: 1, margin: 0 }}>{d.judul || d.menu}</h1>
          {d.subjudul && <p style={{ fontSize: 40 * s, fontWeight: 600, margin: 0, opacity: 0.92 }}>{d.subjudul}</p>}
          <div style={{ display: "flex", alignItems: "center", gap: 24 * s, flexWrap: "wrap", marginTop: 10 * s }}>
            {d.harga && <span style={{ background: t.aksen, color: "#1d1d1d", fontSize: 64 * s, fontWeight: 800, padding: `${6 * s}px ${30 * s}px`, borderRadius: 24 * s }}>{d.harga}</span>}
            <WA wa={d.wa} size={36 * s} />
          </div>
        </div>
      </div>
    );
  }

  if (gaya === "promo") {
    return (
      <div style={{ ...base, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: `${80 * s}px ${70 * s}px`, justifyContent: "space-between" }}>
        <p style={{ margin: 0, fontSize: 40 * s, fontWeight: 700, opacity: 0.9 }}>{d.usaha}</p>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 * s }}>
          <span style={{ background: t.aksen, color: "#1d1d1d", fontSize: 54 * s, fontWeight: 800, padding: `${8 * s}px ${40 * s}px`, borderRadius: 999, transform: "rotate(-3deg)" }}>{d.badge || "PROMO"}</span>
          <h1 style={{ fontSize: 104 * s, fontWeight: 800, lineHeight: 1, margin: 0 }}>{d.judul || d.menu}</h1>
          <div style={{ position: "relative" }}><Visual d={d} t={t} ukuran={(tinggi > 1.5 ? 600 : 400) * s} /></div>
          {d.hargaCoret && <p style={{ margin: 0, fontSize: 56 * s, fontWeight: 700, textDecoration: "line-through", textDecorationThickness: 6 * s, opacity: 0.75 }}>{d.hargaCoret}</p>}
          {d.harga && <p style={{ margin: 0, fontSize: 140 * s, fontWeight: 800, lineHeight: 1, color: t.aksen }}>{d.harga}</p>}
          {d.subjudul && <p style={{ margin: 0, fontSize: 38 * s, fontWeight: 600 }}>{d.subjudul}</p>}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 * s }}>
          {d.ajakan && <p style={{ margin: 0, fontSize: 38 * s, fontWeight: 800 }}>{d.ajakan}</p>}
          <WA wa={d.wa} size={38 * s} />
        </div>
      </div>
    );
  }

  // testimoni
  return (
    <div style={{ ...base, background: t.lembut, color: "#1d1d1d", padding: `${80 * s}px ${70 * s}px`, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <p style={{ margin: 0, fontSize: 40 * s, fontWeight: 800, color: t.bg === "#F9D8D6" ? t.aksen : t.bg }}>{d.usaha}</p>
        <span style={{ fontSize: 44 * s, color: "#F5B400", letterSpacing: 4 * s }}>★★★★★</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 30 * s }}>
        <span style={{ fontSize: 220 * s, lineHeight: 0.6, fontWeight: 800, color: t.bg === "#F9D8D6" ? t.aksen : t.bg }}>“</span>
        <p style={{ margin: 0, fontSize: (tinggi > 1.5 ? 70 : 60) * s, fontWeight: 700, lineHeight: 1.25 }}>{d.testimoni || "Enak banget, anak-anak sampai minta tambah. Pasti order lagi!"}</p>
        <p style={{ margin: 0, fontSize: 38 * s, fontWeight: 600, opacity: 0.7 }}>— {d.pemberi || "Pelanggan setia"}</p>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 30 * s, background: t.bg, color: t.fg, borderRadius: 40 * s, padding: 30 * s }}>
        {d.foto ? <img src={d.foto} alt="" style={{ width: 180 * s, height: 180 * s, objectFit: "cover", borderRadius: 28 * s }} /> : <div style={{ width: 180 * s, height: 180 * s, borderRadius: 28 * s, background: t.lembut, display: "grid", placeItems: "center", fontSize: 100 * s }}>{d.emoji}</div>}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 * s }}>
          <p style={{ margin: 0, fontSize: 48 * s, fontWeight: 800 }}>{d.menu}</p>
          {d.harga && <p style={{ margin: 0, fontSize: 44 * s, fontWeight: 800, color: t.aksen }}>{d.harga}</p>}
          {d.wa && <p style={{ margin: 0, fontSize: 30 * s, fontWeight: 700, opacity: 0.9 }}>Pesan via WA {d.wa}</p>}
        </div>
      </div>
    </div>
  );
}

function Template({ k, d, t, gaya = "klasik" }: { k: FormatK; d: Data; t: Tema; gaya?: GayaK }) {
  if (gaya !== "klasik" && (k === "post" || k === "story" || k === "feed")) return <TemplateGaya k={k} d={d} t={t} gaya={gaya} />;
  const f = FORMAT.find((x) => x.k === k)!;
  const base: React.CSSProperties = { width: f.w, height: f.h, background: t.bg, color: t.fg, fontFamily: font, position: "relative", overflow: "hidden", boxSizing: "border-box" };
  const deko = (
    <>
      {/* Bingkai ganda ala label kemasan, pengganti gelembung dekoratif */}
      <div style={{ position: "absolute", inset: Math.min(f.w, f.h) * 0.03, border: `${Math.max(4, f.w * 0.004)}px solid ${t.aksen}`, borderRadius: Math.min(f.w, f.h) * 0.03, opacity: 0.9 }} />
      <div style={{ position: "absolute", inset: Math.min(f.w, f.h) * 0.045, border: `${Math.max(2, f.w * 0.0018)}px solid ${t.fg}`, borderRadius: Math.min(f.w, f.h) * 0.022, opacity: 0.35 }} />
    </>
  );

  if (k === "post" || k === "story" || k === "feed") {
    const story = k === "story";
    const feed = k === "feed";
    return (
      <div style={{ ...base, padding: story ? 90 : 70, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", justifyContent: "space-between" }}>
        {deko}
        <p style={{ fontSize: story ? 44 : 38, fontWeight: 700, opacity: 0.9, position: "relative" }}>{d.usaha}</p>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: story ? 40 : feed ? 28 : 24 }}>
          <Badge teks={d.badge} t={t} size={story ? 36 : 28} />
          <h1 style={{ fontSize: story ? 120 : 96, fontWeight: 800, lineHeight: 1.02, margin: 0 }}>{d.judul || d.menu}</h1>
          <Visual d={d} t={t} ukuran={story ? 640 : feed ? 520 : 380} />
          <p style={{ fontSize: story ? 46 : 36, fontWeight: 600, maxWidth: "90%", margin: 0 }}>{d.subjudul}</p>
          {d.harga && <p style={{ fontSize: story ? 96 : 72, fontWeight: 800, color: t.aksen, margin: 0 }}>{d.harga}</p>}
        </div>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          {d.ajakan && <p style={{ fontSize: story ? 42 : 32, fontWeight: 800, margin: 0 }}>{d.ajakan}</p>}
          <WA wa={d.wa} t={t} size={story ? 44 : 34} />
        </div>
      </div>
    );
  }

  if (k === "brosur" || k === "papan") {
    const papan = k === "papan";
    const items = d.daftar.length ? d.daftar : [{ nama: d.menu, harga: d.harga }];
    return (
      <div style={{ ...base, padding: papan ? 80 : 90, display: "flex", flexDirection: papan ? "row" : "column", gap: papan ? 80 : 50 }}>
        {deko}
        <div style={{ position: "relative", flex: papan ? "0 0 38%" : undefined, display: "flex", flexDirection: "column", alignItems: papan ? "flex-start" : "center", textAlign: papan ? "left" : "center", gap: 24, justifyContent: "center" }}>
          <Badge teks={d.badge} t={t} size={30} />
          <h1 style={{ fontSize: papan ? 110 : 100, fontWeight: 800, lineHeight: 1, margin: 0 }}>{d.usaha}</h1>
          <p style={{ fontSize: 40, fontWeight: 600, opacity: 0.9, margin: 0 }}>{d.subjudul || "Menu kami"}</p>
          {!papan && <Visual d={d} t={t} ukuran={360} />}
          {papan && <Visual d={d} t={t} ukuran={320} />}
        </div>
        <div style={{ position: "relative", flex: 1, background: t.lembut, color: "#1d1d1d", borderRadius: 40, padding: papan ? "50px 60px" : "50px 60px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 6 }}>
          <p style={{ fontSize: 40, fontWeight: 800, color: t.bg === "#F5B400" ? "#8a5a00" : t.bg, margin: "0 0 12px" }}>DAFTAR MENU</p>
          {items.slice(0, papan ? 8 : 10).map((m, i) => (
            <div key={i} style={{ display: "flex", alignItems: "baseline", gap: 16, fontSize: papan ? 44 : 46, padding: "10px 0", borderBottom: "3px dashed rgba(0,0,0,.12)" }}>
              <span style={{ fontWeight: 700, flexShrink: 1 }}>{m.nama}</span>
              <span style={{ flex: 1 }} />
              <span style={{ fontWeight: 800, whiteSpace: "nowrap" }}>{m.harga}</span>
            </div>
          ))}
          <div style={{ marginTop: 30, display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
            <WA wa={d.wa} t={t} size={36} />
            {d.ajakan && <span style={{ fontSize: 34, fontWeight: 700 }}>{d.ajakan}</span>}
          </div>
        </div>
      </div>
    );
  }

  if (k === "spanduk") {
    return (
      <div style={{ ...base, padding: "60px 120px", display: "flex", alignItems: "center", gap: 90 }}>
        {deko}
        <div style={{ position: "relative" }}><Visual d={d} t={t} ukuran={560} /></div>
        <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>
          <Badge teks={d.badge} t={t} size={40} />
          <h1 style={{ fontSize: 190, fontWeight: 800, lineHeight: 0.95, margin: 0 }}>{d.usaha}</h1>
          <p style={{ fontSize: 64, fontWeight: 700, margin: 0 }}>{d.judul || d.menu}{d.harga ? ` · ${d.harga}` : ""}</p>
        </div>
        <div style={{ position: "relative" }}><WA wa={d.wa} t={t} size={60} /></div>
      </div>
    );
  }

  // stiker
  return (
    <div style={{ width: f.w, height: f.h, fontFamily: font, display: "grid", placeItems: "center", background: "transparent" }}>
      <div style={{ width: 760, height: 760, borderRadius: "50%", background: t.bg, color: t.fg, border: `22px solid ${t.aksen}`, boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 10, padding: 60 }}>
        <div style={{ fontSize: 150, lineHeight: 1 }}>{d.emoji}</div>
        <p style={{ fontSize: 86, fontWeight: 800, lineHeight: 1, margin: 0 }}>{d.usaha}</p>
        <p style={{ fontSize: 38, fontWeight: 600, margin: 0, opacity: 0.9 }}>{d.badge || d.menu}</p>
        {d.wa && <p style={{ fontSize: 34, fontWeight: 700, margin: "10px 0 0" }}>WA {d.wa}</p>}
      </div>
    </div>
  );
}

export default function Desain() {
  const { user, profil } = useAuth();
  const [menuList, setMenuList] = useState<Menu[]>([]);
  const [fmt, setFmt] = useState<FormatK>("feed");
  const [gaya, setGaya] = useState<GayaK>("klasik");
  const [pakaiMenu, setPakaiMenu] = useState<string | null>(null);
  const [tema, setTema] = useState(0);
  const [proses, setProses] = useState("");
  const [err, setErr] = useState("");
  const [d, setD] = useState<Data>({
    usaha: "Nama Usahamu", menu: "Risol Mayo", harga: "Rp5.000", wa: "", judul: "Risol Mayo Lumer", subjudul: "Kulit renyah, isi mayo melimpah", ajakan: "Pesan sekarang via WA", badge: "Fresh tiap hari", foto: fotoResep("risol-mayo-sosis") ?? null, emoji: "🌯", daftar: [], hargaCoret: "Rp6.000", testimoni: "", pemberi: "",
  });
  const ref = useRef<HTMLDivElement>(null);
  const wadah = useRef<HTMLDivElement>(null);
  const [lebar, setLebar] = useState(340);

  useEffect(() => {
    if (profil) setD((x) => ({ ...x, usaha: profil.nama_usaha || x.usaha, wa: profil.whatsapp || x.wa }));
  }, [profil]);
  useEffect(() => {
    if (!user) return;
    supabase().from("menu").select("*").order("urutan").order("created_at").then(({ data, error }) => {
      if (error) return void laporGalat(error, "desain:muat-menu");
      const m = (data as Menu[]) ?? [];
      setMenuList(m);
      if (m.length) setD((x) => ({ ...x, daftar: m.map((i) => ({ nama: i.nama, harga: "Rp" + Number(i.harga).toLocaleString("id-ID") })) }));
    });
  }, [user]);
  useEffect(() => {
    const ob = new ResizeObserver(([e]) => setLebar(e.contentRect.width));
    if (wadah.current) ob.observe(wadah.current);
    return () => ob.disconnect();
  }, []);

  const f = FORMAT.find((x) => x.k === fmt)!;
  const skala = lebar / f.w;
  const t = TEMA[tema];

  /** Isi desain dari menu jualan: nama, harga, dan fotonya (diubah ke data URL agar ikut terekspor ke PNG) */
  const pilihMenu = async (m: Menu) => {
    setPakaiMenu(m.id);
    const harga = "Rp" + Number(m.harga).toLocaleString("id-ID");
    setD((x) => ({ ...x, menu: m.nama, judul: m.nama, harga, subjudul: m.deskripsi?.slice(0, 60) || x.subjudul, emoji: m.emoji || x.emoji, foto: m.foto_url ?? x.foto }));
    if (!m.foto_url) return;
    try {
      const blob = await (await fetch(m.foto_url)).blob();
      const url = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(blob); });
      setD((x) => (x.menu === m.nama ? { ...x, foto: url } : x));
    } catch (e) {
      laporGalat(e, "desain:foto-menu");
    }
  };

  const isiAI = async () => {
    setErr("");
    setProses("ai");
    try {
      const r = await tanyaAI<{ judul: string; subjudul: string; ajakan: string; badge: string }>({ mode: "desain", menu: d.menu, harga: d.harga });
      setD({ ...d, ...r });
    } catch (e) {
      setErr((e as Error).message);
    }
    setProses("");
  };

  const ekspor = async (bagikan = false) => {
    if (!ref.current) return;
    setProses("unduh");
    try {
      const url = await toPng(ref.current, { width: f.w, height: f.h, pixelRatio: 1, cacheBust: true });
      const nama = `${(d.usaha || "promo").replace(/\s+/g, "-").toLowerCase()}-${fmt}.png`;
      if (bagikan && navigator.share) {
        const blob = await (await fetch(url)).blob();
        const file = new File([blob], nama, { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: d.usaha });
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

  const pilihFoto = (file: File) => {
    const r = new FileReader();
    r.onload = () => setD({ ...d, foto: r.result as string });
    r.readAsDataURL(file);
  };

  const input = (k: keyof Data, label: string, ph?: string) => (
    <div>
      <label htmlFor={`ds-${String(k)}`} className="label">{label}</label>
      <input id={`ds-${String(k)}`} className="input" value={d[k] as string} placeholder={ph} onChange={(e) => setD({ ...d, [k]: e.target.value })} />
    </div>
  );

  return (
    <main>
      <Header judul="Desain Promosi" kembali="/alat" />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
        {FORMAT.map((x) => <button key={x.k} className={`chip ${fmt === x.k ? "chip-aktif" : ""}`} onClick={() => setFmt(x.k)}>{x.n}</button>)}
      </div>

      {(fmt === "post" || fmt === "feed" || fmt === "story") && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2" role="group" aria-label="Gaya desain">
          {GAYA.map((x) => <button key={x.k} aria-pressed={gaya === x.k} className={`chip min-h-10 text-xs ${gaya === x.k ? "bg-brand-900 text-white" : "bg-kertas shadow-none"}`} onClick={() => setGaya(x.k)}>{x.n}</button>)}
        </div>
      )}
      {menuList.length > 0 && (
        <section aria-label="Pakai menu jualanmu" className="mb-2">
          <p className="mb-1 text-xs font-semibold text-tinta/70">Pakai menu & foto jualanmu</p>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {menuList.map((m) => (
              <button key={m.id} type="button" aria-pressed={pakaiMenu === m.id} onClick={() => pilihMenu(m)} className={`flex w-20 shrink-0 flex-col items-center gap-1 rounded-2xl p-1.5 text-center text-[11px] font-bold leading-tight ${pakaiMenu === m.id ? "bg-brand-100 ring-2 ring-brand-600" : ""}`}>
                {m.foto_url ? <img src={m.foto_url} alt="" className="size-14 rounded-xl object-cover" loading="lazy" /> : <span className="grid size-14 place-items-center rounded-xl bg-kertas text-2xl">{m.emoji || m.nama[0]}</span>}
                <span className="line-clamp-2">{m.nama}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div ref={wadah} className="mt-2 w-full">
        <div className="overflow-hidden rounded-2xl shadow-lg ring-1 ring-black/10" style={{ width: lebar, height: f.h * skala, background: fmt === "stiker" ? "repeating-conic-gradient(#eee 0 25%, #fff 0 50%) 0 0/20px 20px" : undefined }}>
          <div style={{ transform: `scale(${skala})`, transformOrigin: "top left", width: f.w, height: f.h }}>
            <div ref={ref}><Template k={fmt} d={d} t={t} gaya={gaya} /></div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        {TEMA.map((x, i) => (
          <button key={x.n} aria-label={x.n} onClick={() => setTema(i)} className={`size-9 rounded-full ring-offset-2 ${tema === i ? "ring-2 ring-tinta" : ""}`} style={{ background: `linear-gradient(135deg, ${x.bg} 60%, ${x.aksen} 60%)` }} />
        ))}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <button className="tombol" onClick={() => ekspor(false)} disabled={!!proses}><Download size={18} />{proses === "unduh" ? "Membuat..." : "Unduh PNG"}</button>
        <button className="tombol-2" onClick={() => ekspor(true)} disabled={!!proses}><Share2 size={18} />Bagikan</button>
      </div>
      {err && <p className="mt-2 text-center text-sm text-cabai-500">{err}</p>}

      <section className="kartu mt-4 space-y-3 p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold">Isi desain</h2>
          <button className="flex items-center gap-1 rounded-full bg-kunyit-100 px-3 py-1.5 text-sm font-bold text-tinta" onClick={isiAI} disabled={!!proses || !user}>
            <Sparkles size={16} className="text-kunyit-500" />{proses === "ai" ? "Menulis..." : "Tulis pakai AI"}
          </button>
        </div>
        {!user && <p className="text-xs text-tinta/70">Masuk untuk memakai tulisan otomatis AI. Kamu tetap bisa mengisi manual.</p>}
        {input("usaha", "Nama usaha")}
        <div className="grid grid-cols-2 gap-3">
          {input("menu", "Menu")}
          {input("harga", "Harga", "Rp10.000")}
        </div>
        {input("judul", "Judul")}
        {input("subjudul", "Subjudul")}
        <div className="grid grid-cols-2 gap-3">
          {input("badge", "Label kecil")}
          {input("ajakan", "Ajakan")}
        </div>
        {gaya === "promo" && input("hargaCoret", "Harga normal (dicoret)", "Rp15.000")}
        {gaya === "testimoni" && (
          <>
            <div>
              <label className="label">Testimoni pelanggan</label>
              <textarea className="input min-h-20" maxLength={160} value={d.testimoni} placeholder="Salin ulasan dari chat WA pelanggan" onChange={(e) => setD({ ...d, testimoni: e.target.value })} />
            </div>
            {input("pemberi", "Nama pemberi testimoni", "Bu Rina, Bekasi")}
          </>
        )}
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          {input("wa", "Nomor WhatsApp", "0812xxxx")}
          {input("emoji", "Emoji")}
        </div>
        <label className="tombol-2 w-full cursor-pointer"><ImagePlus size={18} />{d.foto ? "Ganti foto makanan" : "Pakai foto makanan"}<input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && pilihFoto(e.target.files[0])} /></label>
        {d.foto && <button className="min-h-11 w-full text-sm font-semibold text-cabai-600" onClick={() => setD({ ...d, foto: null })}>Hapus foto</button>}
        {(fmt === "brosur" || fmt === "papan") && (
          <p className="text-xs text-tinta/70">
            Daftar menu diambil dari menu jualanmu ({menuList.length} menu). {menuList.length === 0 && "Tambahkan menu di Catat Jualan > Menu."}
          </p>
        )}
      </section>
    </main>
  );
}
