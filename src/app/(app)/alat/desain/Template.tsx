import type { CSSProperties } from "react";
import { AMAN_STORY, FORMAT, hargaTampil, persenHemat, ukuranMuat, type FormatK, type GayaK, type Tema, type TujuanK } from "@/lib/promosi";

export type IsiDesain = {
  tujuan: TujuanK;
  usaha: string;
  menu: string;
  harga: string;
  hargaCoret: string;
  waktu: string;
  wa: string;
  judul: string;
  subjudul: string;
  badge: string;
  ajakan: string;
  foto: string | null;
  zoom: number;
  posY: number;
  daftar: { nama: string; harga: string }[];
};

const DISPLAY = "var(--font-bricolage), var(--font-jakarta), system-ui, sans-serif";
const BODY = "var(--font-jakarta), system-ui, sans-serif";

/** Format dan gaya yang tersedia per format. */
export const GAYA_UNTUK: Record<FormatK, GayaK[]> = {
  feed: ["foto", "bagi", "bingkai", "menu"],
  story: ["foto", "bagi", "bingkai", "menu"],
  kotak: ["foto", "bagi", "bingkai", "menu"],
  brosur: ["menu"],
  papan: ["bagi", "menu"],
  spanduk: [],
  stiker: [],
};

function Foto({ d, t, style, polos }: { d: IsiDesain; t: Tema; style?: CSSProperties; polos?: boolean }) {
  if (!d.foto) {
    // Tanpa foto: latar pola + inisial menu, tetap rapi
    const inisial = (d.menu.trim() || d.usaha.trim() || "W").slice(0, 1).toUpperCase();
    return (
      <div style={{ overflow: "hidden", position: "relative", containerType: "size", background: t.aksen, backgroundImage: `repeating-linear-gradient(135deg, rgba(255,255,255,.14) 0 22px, transparent 22px 44px)`, display: "grid", placeItems: "center", ...style }}>
        {!polos && <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: "min(46cqw, 60cqh)", color: t.aksenFg, opacity: 0.22, lineHeight: 1 }}>{inisial}</span>}
      </div>
    );
  }
  return (
    <div style={{ overflow: "hidden", position: "relative", ...style }}>
      <img src={d.foto} alt="" crossOrigin="anonymous" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${d.posY}%`, transform: `scale(${d.zoom})`, transformOrigin: `50% ${d.posY}%` }} />
    </div>
  );
}

function IkonWA({ size, warna = "#fff" }: { size: number; warna?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={warna} style={{ flexShrink: 0 }}>
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6-.3.3c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.2.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4Z" />
    </svg>
  );
}

function Badge({ teks, t, u, style }: { teks: string; t: Tema; u: number; style?: CSSProperties }) {
  if (!teks.trim()) return null;
  return (
    <span style={{ display: "inline-block", alignSelf: "flex-start", background: t.aksen, color: t.aksenFg, fontFamily: BODY, fontWeight: 800, fontSize: 30 * u, letterSpacing: 0.5 * u, padding: `${12 * u}px ${26 * u}px`, borderRadius: 999, whiteSpace: "nowrap", ...style }}>
      {teks}
    </span>
  );
}

/** Tombol ajakan + nomor WA dalam satu pil */
function Ajakan({ d, u, gelap, style }: { d: IsiDesain; u: number; gelap?: boolean; style?: CSSProperties }) {
  if (!d.ajakan.trim() && !d.wa.trim()) return null;
  const bg = gelap ? "#111" : "#fff", fg = gelap ? "#fff" : "#111";
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 18 * u, background: bg, color: fg, borderRadius: 999, padding: `${14 * u}px ${30 * u}px ${14 * u}px ${16 * u}px`, fontFamily: BODY, ...style }}>
      <span style={{ display: "grid", placeItems: "center", width: 64 * u, height: 64 * u, borderRadius: 999, background: "#25D366", flexShrink: 0 }}><IkonWA size={38 * u} /></span>
      <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
        {d.ajakan.trim() && <span style={{ fontWeight: 800, fontSize: 32 * u }}>{d.ajakan}</span>}
        {d.wa.trim() && <span style={{ fontWeight: 600, fontSize: (d.ajakan.trim() ? 28 : 34) * u, opacity: d.ajakan.trim() ? 0.75 : 1 }}>{d.wa}</span>}
      </span>
    </div>
  );
}

/** Stiker harga bulat */
function StikerHarga({ d, t, diameter, style }: { d: IsiDesain; t: Tema; diameter: number; style?: CSSProperties }) {
  const h = hargaTampil(d.harga);
  if (!h) return null;
  const coret = d.tujuan === "promo" ? hargaTampil(d.hargaCoret) : null;
  const hemat = d.tujuan === "promo" ? persenHemat(d.hargaCoret, d.harga) : null;
  const ukAngka = ukuranMuat(h.angka, diameter * 0.74, diameter * 0.3, diameter * 0.12, 1, 0.6);
  const atas = coret ? `${coret.depan}${coret.angka}` : d.tujuan === "paket" ? "mulai" : d.tujuan === "promo" ? "cuma" : "";
  return (
    <div style={{ width: diameter, height: diameter, borderRadius: "50%", background: t.aksen, color: t.aksenFg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: "rotate(-8deg)", boxShadow: `0 ${diameter * 0.04}px ${diameter * 0.1}px rgba(0,0,0,.28)`, fontFamily: DISPLAY, lineHeight: 1, ...style }}>
      {atas && <span style={{ fontFamily: BODY, fontWeight: 700, fontSize: diameter * 0.1, textDecoration: coret ? "line-through" : undefined, opacity: 0.8, marginBottom: diameter * 0.03 }}>{atas}</span>}
      <span style={{ display: "flex", alignItems: "flex-start", fontWeight: 800 }}>
        {h.depan && <span style={{ fontSize: ukAngka * 0.42, marginTop: ukAngka * 0.1, marginRight: diameter * 0.01 }}>{h.depan}</span>}
        <span style={{ fontSize: ukAngka, letterSpacing: -ukAngka * 0.03 }}>{h.angka}</span>
      </span>
      {hemat && <span style={{ fontFamily: BODY, fontWeight: 800, fontSize: diameter * 0.085, marginTop: diameter * 0.04, background: t.aksenFg, color: t.aksen, padding: `${diameter * 0.015}px ${diameter * 0.05}px`, borderRadius: 999 }}>Hemat {hemat}%</span>}
    </div>
  );
}

/** Kotak harga memanjang untuk panel */
function KotakHarga({ d, t, u, style }: { d: IsiDesain; t: Tema; u: number; style?: CSSProperties }) {
  const h = hargaTampil(d.harga);
  if (!h) return null;
  const coret = d.tujuan === "promo" ? hargaTampil(d.hargaCoret) : null;
  const hemat = d.tujuan === "promo" ? persenHemat(d.hargaCoret, d.harga) : null;
  return (
    <div style={{ display: "inline-flex", flexDirection: "column", background: t.aksen, color: t.aksenFg, borderRadius: 28 * u, padding: `${16 * u}px ${32 * u}px ${20 * u}px`, lineHeight: 1, ...style }}>
      <span style={{ fontFamily: BODY, fontWeight: 700, fontSize: 26 * u, opacity: 0.8, display: "flex", gap: 12 * u, alignItems: "center", minHeight: 30 * u }}>
        {coret ? <span style={{ textDecoration: "line-through" }}>{coret.depan}{coret.angka}</span> : <span>{d.tujuan === "paket" ? "Mulai" : "Harga"}</span>}
        {hemat && <span style={{ background: t.aksenFg, color: t.aksen, borderRadius: 999, padding: `${4 * u}px ${12 * u}px`, fontWeight: 800 }}>-{hemat}%</span>}
      </span>
      <span style={{ fontFamily: DISPLAY, fontWeight: 800, display: "flex", alignItems: "flex-start", marginTop: 6 * u }}>
        {h.depan && <span style={{ fontSize: 40 * u, marginTop: 10 * u, marginRight: 4 * u }}>{h.depan}</span>}
        <span style={{ fontSize: 96 * u, letterSpacing: -2 * u }}>{h.angka}</span>
      </span>
    </div>
  );
}

function NamaUsaha({ teks, u, warna, style }: { teks: string; u: number; warna: string; style?: CSSProperties }) {
  if (!teks.trim()) return null;
  return <p style={{ margin: 0, fontFamily: BODY, fontWeight: 800, fontSize: 32 * u, color: warna, letterSpacing: 0.3 * u, ...style }}>{teks}</p>;
}

/** Area aman konten per format potret */
function area(k: FormatK, w: number) {
  const u = w / 1080;
  if (k === "story") return { u, x: 80, atas: AMAN_STORY.atas + 30, bawah: AMAN_STORY.bawah + 30 };
  if (k === "kotak") return { u, x: 64, atas: 60, bawah: 60 };
  return { u, x: 72, atas: 72, bawah: 72 };
}

function GayaFoto({ k, d, t, w }: { k: FormatK; d: IsiDesain; t: Tema; w: number }) {
  const a = area(k, w);
  const judul = d.judul || d.menu;
  const lebarTeks = w - a.x * 2;
  const ukJudul = ukuranMuat(judul, lebarTeks, k === "story" ? 150 : k === "kotak" ? 112 : 128, 56, 3);
  const dia = k === "story" ? 330 : k === "kotak" ? 260 : 290;
  return (
    <>
      <Foto d={d} t={t} polos style={{ position: "absolute", inset: 0 }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.5) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 40%, rgba(0,0,0,.55) 62%, rgba(0,0,0,.88) 100%)" }} />
      <div style={{ position: "absolute", top: a.atas, left: a.x, right: a.x + dia * 0.75, display: "flex", alignItems: "center", gap: 14 }}>
        <span style={{ width: 14, height: 14, borderRadius: 99, background: t.aksen, flexShrink: 0 }} />
        <NamaUsaha teks={d.usaha} u={a.u * 1.05} warna="#fff" />
      </div>
      <StikerHarga d={d} t={t} diameter={dia} style={{ position: "absolute", top: a.atas - 16, right: a.x - 16 }} />
      <div style={{ position: "absolute", left: a.x, right: a.x, bottom: a.bawah, display: "flex", flexDirection: "column", gap: 22, color: "#fff" }}>
        <Badge teks={d.badge} t={t} u={a.u * 1.05} />
        <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 800, fontSize: ukJudul, lineHeight: 0.98, letterSpacing: -ukJudul * 0.02, textWrap: "balance" }}>{judul}</h1>
        {d.subjudul.trim() && <p style={{ margin: 0, fontFamily: BODY, fontWeight: 600, fontSize: 38 * a.u, lineHeight: 1.3, opacity: 0.92, maxWidth: "92%" }}>{d.subjudul}</p>}
        <Ajakan d={d} u={a.u} style={{ alignSelf: "flex-start", marginTop: 10 }} />
      </div>
    </>
  );
}

function GayaBagi({ k, d, t, w, h }: { k: FormatK; d: IsiDesain; t: Tema; w: number; h: number }) {
  const a = area(k, w);
  const tinggiFoto = Math.round(h * (k === "story" ? 0.5 : k === "kotak" ? 0.52 : 0.55));
  const lengkung = 64 * a.u;
  const judul = d.judul || d.menu;
  const ukJudul = ukuranMuat(judul, w - a.x * 2, k === "story" ? 132 : k === "kotak" ? 92 : 108, 52, 2);
  return (
    <>
      <Foto d={d} t={t} style={{ position: "absolute", top: 0, left: 0, right: 0, height: tinggiFoto + lengkung }} />
      {d.usaha.trim() && (
        <div style={{ position: "absolute", top: k === "story" ? a.atas : 48 * a.u, left: a.x, background: "rgba(255,255,255,.94)", borderRadius: 999, padding: `${12 * a.u}px ${28 * a.u}px` }}>
          <NamaUsaha teks={d.usaha} u={a.u * 0.95} warna="#111" />
        </div>
      )}
      <div style={{ position: "absolute", top: tinggiFoto, left: 0, right: 0, bottom: 0, background: t.bg, color: t.fg, borderRadius: `${lengkung}px ${lengkung}px 0 0`, padding: `${70 * a.u}px ${a.x}px ${k === "story" ? a.bawah : 64 * a.u}px`, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <Badge teks={d.badge} t={t} u={a.u * 1.05} style={{ position: "absolute", top: -30 * a.u, left: a.x, boxShadow: "0 6px 18px rgba(0,0,0,.18)" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 16 * a.u }}>
          <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 800, fontSize: ukJudul, lineHeight: 1, letterSpacing: -ukJudul * 0.02, textWrap: "balance" }}>{judul}</h1>
          {d.subjudul.trim() && <p style={{ margin: 0, fontFamily: BODY, fontWeight: 600, fontSize: 36 * a.u, lineHeight: 1.3, opacity: 0.88 }}>{d.subjudul}</p>}
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 * a.u, flexWrap: "wrap" }}>
          <KotakHarga d={d} t={t} u={a.u} />
          <Ajakan d={d} u={a.u * 0.92} gelap={t.terang} />
        </div>
      </div>
    </>
  );
}

function GayaBingkai({ k, d, t, w }: { k: FormatK; d: IsiDesain; t: Tema; w: number }) {
  const a = area(k, w);
  const judul = d.judul || d.menu;
  const ukJudul = ukuranMuat(judul, w - a.x * 2, k === "story" ? 140 : k === "kotak" ? 100 : 118, 52, d.foto ? 2 : 4, 0.56);
  const lebarFoto = w - a.x * 2 - 40 * a.u;
  const tinggiFoto = k === "story" ? lebarFoto * 0.6 : k === "kotak" ? lebarFoto * 0.4 : lebarFoto * 0.56;
  const dia = k === "story" ? 290 : k === "kotak" ? 210 : 250;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(${t.fg}22 2.5px, transparent 3px)`, backgroundSize: "34px 34px" }} />
      <div style={{ position: "absolute", inset: `${a.atas}px ${a.x}px ${a.bawah}px`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: (k === "story" ? 50 : 44) * a.u, textAlign: "center", color: t.fg }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 * a.u, width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 * a.u, width: "100%" }}>
            <span style={{ flex: 1, height: 3 * a.u, background: t.fg, opacity: 0.35 }} />
            <NamaUsaha teks={d.usaha || " "} u={a.u} warna={t.fg} />
            <span style={{ flex: 1, height: 3 * a.u, background: t.fg, opacity: 0.35 }} />
          </div>
          <Badge teks={d.badge} t={t} u={a.u * 1.05} style={{ alignSelf: "center" }} />
          <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 800, fontSize: ukJudul, lineHeight: 0.98, letterSpacing: -ukJudul * 0.02, textWrap: "balance" }}>{judul}</h1>
        </div>
        {d.foto ? (
          <div style={{ position: "relative", width: lebarFoto, height: tinggiFoto, flexShrink: 0 }}>
            <Foto d={d} t={t} style={{ position: "absolute", inset: 0, borderRadius: 44 * a.u, border: `${14 * a.u}px solid ${t.panel}`, transform: "rotate(-2deg)", boxShadow: "0 18px 40px rgba(0,0,0,.25)" }} />
            <StikerHarga d={d} t={t} diameter={dia * a.u} style={{ position: "absolute", right: -36 * a.u, bottom: -dia * 0.22 * a.u }} />
          </div>
        ) : (
          <StikerHarga d={d} t={t} diameter={dia * 1.2 * a.u} />
        )}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 * a.u }}>
          {d.subjudul.trim() && <p style={{ margin: 0, fontFamily: BODY, fontWeight: 700, fontSize: 38 * a.u, lineHeight: 1.3, maxWidth: d.foto ? "64%" : "88%", textWrap: "balance" }}>{d.subjudul}</p>}
          <Ajakan d={d} u={a.u} gelap={t.terang} />
        </div>
      </div>
    </>
  );
}

/** Daftar menu; ukuran huruf menyesuaikan tinggi yang tersedia agar tidak meluber. */
function DaftarMenu({ d, u, fg, maks, tinggi }: { d: IsiDesain; u: number; fg: string; maks: number; tinggi: number }) {
  const items = (d.daftar.length ? d.daftar : [{ nama: d.menu, harga: d.harga }]).filter((m) => m.nama.trim()).slice(0, maks);
  const uk = Math.max(26, Math.min(50, (tinggi / Math.max(1, items.length) / u - 40) / 1.25));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 * u, color: fg }}>
      {items.map((m, i) => {
        const hg = hargaTampil(m.harga);
        return (
          <div key={i} style={{ display: "flex", alignItems: "baseline", gap: 16 * u, padding: `${12 * u}px 0` }}>
            <span style={{ fontFamily: BODY, fontWeight: 700, fontSize: uk * u, lineHeight: 1.2 }}>{m.nama}</span>
            <span style={{ flex: 1, borderBottom: `${4 * u}px dotted ${fg}`, opacity: 0.35, transform: `translateY(-${8 * u}px)`, minWidth: 30 * u }} />
            <span style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: uk * 1.05 * u, whiteSpace: "nowrap" }}>{hg ? `${hg.depan}${hg.angka}` : ""}</span>
          </div>
        );
      })}
    </div>
  );
}

function GayaMenu({ k, d, t, w, h }: { k: FormatK; d: IsiDesain; t: Tema; w: number; h: number }) {
  const potret = h >= w;
  if (!potret) {
    // Papan 16:9: foto kiri, daftar kanan
    const u = h / 1080;
    return (
      <>
        <Foto d={d} t={t} style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: w * 0.4 }} />
        <div style={{ position: "absolute", top: 0, bottom: 0, left: w * 0.4, right: 0, background: t.panel, color: t.panelFg, padding: `${80 * u}px ${100 * u}px`, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 800, fontSize: ukuranMuat(d.usaha || "Menu Kami", w * 0.6 - 200 * u, 110 * u, 56 * u, 1), lineHeight: 1, color: t.terang ? t.aksen : t.bg }}>{d.usaha || "Menu Kami"}</h1>
            {d.subjudul.trim() && <p style={{ margin: `${14 * u}px 0 0`, fontFamily: BODY, fontWeight: 600, fontSize: 36 * u, opacity: 0.8 }}>{d.subjudul}</p>}
          </div>
          <DaftarMenu d={d} u={u} fg={t.panelFg} maks={8} tinggi={h - 160 * u - 110 * u - (d.subjudul.trim() ? 60 * u : 0) - 92 * u - 100 * u} />
          <Ajakan d={d} u={u} gelap style={{ alignSelf: "flex-start" }} />
        </div>
      </>
    );
  }
  const a = k === "brosur" ? { u: w / 1080, x: 90, atas: 90, bawah: 90 } : area(k, w);
  const tinggiFoto = k === "story" ? h * 0.26 : k === "brosur" ? h * 0.3 : k === "kotak" ? h * 0.24 : h * 0.27;
  const maks = k === "brosur" ? 12 : k === "story" ? 9 : k === "kotak" ? 5 : 7;
  const pakaiFoto = k !== "story";
  const usaha = d.usaha || "Menu Kami";
  const ukUsaha = ukuranMuat(usaha, w - a.x * 2, 112 * a.u, 56 * a.u, 1);
  const atas = pakaiFoto ? 56 * a.u : a.atas;
  const kepala = 54 * a.u + 18 * a.u + ukUsaha + (d.subjudul.trim() ? 34 * a.u * 1.3 + 12 * a.u : 0);
  const ajakan = d.ajakan.trim() || d.wa.trim() ? 92 * a.u : 0;
  const tinggiDaftar = h - (pakaiFoto ? tinggiFoto : 0) - atas - a.bawah - kepala - ajakan - 28 * a.u * 2 - 56 * a.u;
  return (
    <>
      {pakaiFoto && <Foto d={d} t={t} style={{ position: "absolute", top: 0, left: 0, right: 0, height: tinggiFoto }} />}
      <div style={{ position: "absolute", top: pakaiFoto ? tinggiFoto : 0, left: 0, right: 0, bottom: 0, background: t.bg, color: t.fg, padding: `${atas}px ${a.x}px ${a.bawah}px`, display: "flex", flexDirection: "column", gap: 28 * a.u }}>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 20 * a.u }}>
          <div>
            <Badge teks={d.badge || "Daftar Menu"} t={t} u={a.u} />
            <h1 style={{ margin: `${18 * a.u}px 0 0`, fontFamily: DISPLAY, fontWeight: 800, fontSize: ukUsaha, lineHeight: 1, letterSpacing: -2 * a.u, whiteSpace: "nowrap" }}>{usaha}</h1>
            {d.subjudul.trim() && <p style={{ margin: `${12 * a.u}px 0 0`, fontFamily: BODY, fontWeight: 600, fontSize: 34 * a.u, opacity: 0.85 }}>{d.subjudul}</p>}
          </div>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflow: "hidden", background: t.panel, borderRadius: 40 * a.u, padding: `${28 * a.u}px ${44 * a.u}px`, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <DaftarMenu d={d} u={a.u} fg={t.panelFg} maks={maks} tinggi={tinggiDaftar} />
        </div>
        <Ajakan d={d} u={a.u} gelap={t.terang} style={{ alignSelf: "center" }} />
      </div>
    </>
  );
}

function PapanPromo({ d, t, w, h }: { d: IsiDesain; t: Tema; w: number; h: number }) {
  const u = h / 1080;
  const judul = d.judul || d.menu;
  return (
    <>
      <Foto d={d} t={t} style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: w * 0.52 }} />
      <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: w * 0.52, background: t.bg, color: t.fg, borderRadius: `0 ${90 * u}px ${90 * u}px 0`, padding: `${90 * u}px ${110 * u}px`, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        <NamaUsaha teks={d.usaha} u={u * 1.2} warna={t.fg} />
        <div style={{ display: "flex", flexDirection: "column", gap: 26 * u }}>
          <Badge teks={d.badge} t={t} u={u * 1.2} />
          <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 800, fontSize: ukuranMuat(judul, w * 0.52 - 220 * u, 150 * u, 64 * u, 3), lineHeight: 0.98, letterSpacing: -3 * u, textWrap: "balance" }}>{judul}</h1>
          {d.subjudul.trim() && <p style={{ margin: 0, fontFamily: BODY, fontWeight: 600, fontSize: 40 * u, opacity: 0.9 }}>{d.subjudul}</p>}
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 30 * u, flexWrap: "wrap" }}>
          <KotakHarga d={d} t={t} u={u * 1.1} />
          <Ajakan d={d} u={u} gelap={t.terang} />
        </div>
      </div>
    </>
  );
}

function Spanduk({ d, t, w, h }: { d: IsiDesain; t: Tema; w: number; h: number }) {
  const u = h / 800;
  const judul = d.judul || d.menu;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(${t.fg}1f 3px, transparent 3.5px)`, backgroundSize: "44px 44px" }} />
      <Foto d={d} t={t} style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: h * 1.05, borderRadius: `0 ${h / 2}px ${h / 2}px 0` }} />
      <div style={{ position: "absolute", top: 70 * u, bottom: 70 * u, left: h * 1.05 + 110 * u, right: 560 * u, display: "flex", flexDirection: "column", justifyContent: "center", gap: 22 * u, color: t.fg }}>
        <Badge teks={d.badge} t={t} u={u * 1.5} />
        <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 800, fontSize: ukuranMuat(d.usaha || judul, w - h * 1.05 - 670 * u, 210 * u, 90 * u, 1), lineHeight: 0.95, letterSpacing: -4 * u }}>{d.usaha || judul}</h1>
        <p style={{ margin: 0, fontFamily: BODY, fontWeight: 700, fontSize: 64 * u, lineHeight: 1.1 }}>{d.usaha ? judul : d.subjudul}</p>
      </div>
      <div style={{ position: "absolute", right: 110 * u, top: 0, bottom: 0, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 40 * u }}>
        <StikerHarga d={d} t={t} diameter={360 * u} />
        {d.wa.trim() && (
          <div style={{ display: "flex", alignItems: "center", gap: 16 * u, background: "#fff", color: "#111", borderRadius: 999, padding: `${14 * u}px ${30 * u}px ${14 * u}px ${14 * u}px`, fontFamily: BODY, fontWeight: 800, fontSize: 44 * u }}>
            <span style={{ display: "grid", placeItems: "center", width: 66 * u, height: 66 * u, borderRadius: 99, background: "#25D366" }}><IkonWA size={40 * u} /></span>
            {d.wa}
          </div>
        )}
      </div>
    </>
  );
}

function Stiker({ d, t }: { d: IsiDesain; t: Tema }) {
  const nama = d.usaha || d.menu || "Nama Usaha";
  return (
    <div style={{ position: "absolute", inset: 20, borderRadius: "50%", background: t.bg, color: t.fg, border: `22px solid ${t.aksen}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 14, padding: 70 }}>
      <div style={{ position: "absolute", inset: 18, borderRadius: "50%", border: `4px dashed ${t.fg}`, opacity: 0.4 }} />
      {d.badge.trim() && <span style={{ fontFamily: BODY, fontWeight: 800, fontSize: 34, color: t.aksen, letterSpacing: 1 }}>{d.badge}</span>}
      <p style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 800, fontSize: ukuranMuat(nama, 540, 120, 50, 1) >= 72 ? ukuranMuat(nama, 540, 120, 50, 1) : ukuranMuat(nama, 520, 100, 50, 2), lineHeight: 0.98, letterSpacing: -2 }}>{nama}</p>
      {d.menu.trim() && d.usaha.trim() && <p style={{ margin: 0, fontFamily: BODY, fontWeight: 700, fontSize: 38, opacity: 0.9 }}>{d.menu}</p>}
      {d.wa.trim() && <p style={{ margin: "8px 0 0", fontFamily: BODY, fontWeight: 700, fontSize: 32, display: "flex", alignItems: "center", gap: 10 }}><IkonWA size={34} warna={t.fg} />{d.wa}</p>}
    </div>
  );
}

export function Template({ k, gaya, d, t }: { k: FormatK; gaya: GayaK; d: IsiDesain; t: Tema }) {
  const f = FORMAT.find((x) => x.k === k)!;
  const { w, h } = f;
  const pilihan = GAYA_UNTUK[k];
  const g = pilihan.includes(gaya) ? gaya : pilihan[0];
  const base: CSSProperties = { width: w, height: h, position: "relative", overflow: "hidden", boxSizing: "border-box", background: k === "stiker" ? "transparent" : t.bg, color: t.fg, fontFamily: BODY, containerType: "size" };
  let isi;
  if (k === "spanduk") isi = <Spanduk d={d} t={t} w={w} h={h} />;
  else if (k === "stiker") isi = <Stiker d={d} t={t} />;
  else if (k === "papan") isi = g === "menu" ? <GayaMenu k={k} d={d} t={t} w={w} h={h} /> : <PapanPromo d={d} t={t} w={w} h={h} />;
  else if (g === "menu") isi = <GayaMenu k={k} d={d} t={t} w={w} h={h} />;
  else if (g === "bagi") isi = <GayaBagi k={k} d={d} t={t} w={w} h={h} />;
  else if (g === "bingkai") isi = <GayaBingkai k={k} d={d} t={t} w={w} />;
  else isi = <GayaFoto k={k} d={d} t={t} w={w} />;
  return <div style={base}>{isi}</div>;
}
