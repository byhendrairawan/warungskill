import type { CSSProperties, ReactNode } from "react";
import { hitungPaket, persenDiskon, rupiah, tampilWA, tanggalPendek, ukuranMuat, type Desain, type Item } from "@/lib/promosi";

export type Tema = { n: string; bg: string; fg: string; aksen: string; aksenTeks: string; lembut: string; tegas: string };

/** tegas = warna judul di atas latar lembut (harus kontras). */
export const TEMA: Tema[] = [
  { n: "Daun", bg: "#1F7A4D", fg: "#FFFFFF", aksen: "#FFC83D", aksenTeks: "#2B1B00", lembut: "#ECF7F0", tegas: "#16603C" },
  { n: "Cabai", bg: "#C8102E", fg: "#FFFFFF", aksen: "#FFE066", aksenTeks: "#3A0A00", lembut: "#FFF0F1", tegas: "#A50D26" },
  { n: "Kunyit", bg: "#F5B400", fg: "#2B1B00", aksen: "#C8102E", aksenTeks: "#FFFFFF", lembut: "#FFF8E1", tegas: "#8A4B00" },
  { n: "Cokelat", bg: "#5B3A29", fg: "#FFF8EE", aksen: "#F4A261", aksenTeks: "#2B1205", lembut: "#F8EFE7", tegas: "#5B3A29" },
  { n: "Ungu", bg: "#4B2FB0", fg: "#FFFFFF", aksen: "#FFD23F", aksenTeks: "#231300", lembut: "#F1EDFF", tegas: "#4B2FB0" },
  { n: "Arang", bg: "#1E1B18", fg: "#FFF8EE", aksen: "#F4B63F", aksenTeks: "#1E1300", lembut: "#F5EFE6", tegas: "#1E1B18" },
  { n: "Oranye", bg: "#C94A0A", fg: "#FFFFFF", aksen: "#FFE08A", aksenTeks: "#3A1600", lembut: "#FFF4EC", tegas: "#A63C06" },
  { n: "Pastel", bg: "#F9D8D6", fg: "#3B1F1E", aksen: "#C2414B", aksenTeks: "#FFFFFF", lembut: "#FFF5F4", tegas: "#A3303A" },
  { n: "Laut", bg: "#0F5E73", fg: "#FFFFFF", aksen: "#FFB347", aksenTeks: "#2A1500", lembut: "#E8F4F7", tegas: "#0F5E73" },
  { n: "Matcha", bg: "#DDE8C9", fg: "#24311A", aksen: "#3F6B2A", aksenTeks: "#FFFFFF", lembut: "#F5F8EE", tegas: "#3F6B2A" },
];

export type FormatK = "feed" | "story" | "kotak" | "brosur" | "papan" | "spanduk" | "stiker";
export const FORMAT: { k: FormatK; n: string; w: number; h: number; cetak?: boolean; ket: string }[] = [
  { k: "feed", n: "Feed IG 4:5", w: 1080, h: 1350, ket: "Instagram & Facebook" },
  { k: "story", n: "Status WA / Story", w: 1080, h: 1920, ket: "Status WA, Story, TikTok" },
  { k: "kotak", n: "Kotak 1:1", w: 1080, h: 1080, ket: "Katalog WA, Marketplace" },
  { k: "brosur", n: "Brosur A5", w: 1240, h: 1754, cetak: true, ket: "Cetak A5 / tempel" },
  { k: "papan", n: "Papan menu", w: 1920, h: 1080, cetak: true, ket: "Layar/TV, cetak A4 mendatar" },
  { k: "spanduk", n: "Spanduk", w: 2400, h: 800, cetak: true, ket: "Banner 3×1 m gerobak/lapak" },
  { k: "stiker", n: "Stiker", w: 800, h: 800, cetak: true, ket: "Stiker bulat kemasan" },
];

const JUDUL = "var(--font-bricolage), var(--font-jakarta), system-ui, sans-serif";
const TEKS = "var(--font-jakarta), system-ui, sans-serif";
const SKRIP = "var(--font-caveat), cursive";

type P = { d: Desain; t: Tema; w: number; h: number; qr: string | null; daftar: Item[] };

const utama = (d: Desain): Item => d.item[0] ?? { nama: "", harga: 0, foto: null, emoji: "🍽️" };
const hargaUtama = (d: Desain) => (d.tujuan === "paket" ? d.hargaPaket : utama(d).harga);
const fotoPertama = (d: Desain) => d.item.find((i) => i.foto)?.foto ?? null;

/** Foto makanan dengan zoom, posisi, dan filter "cerahkan" (warna lebih menggugah). */
function Foto({ src, d, emoji, style, latar }: { src: string | null; d: Desain; emoji?: string; style: CSSProperties; latar: string }) {
  const a = d.foto;
  if (!src)
    return (
      <div style={{ ...style, background: latar, display: "grid", placeItems: "center", overflow: "hidden" }}>
        <span style={{ fontSize: Math.min(Number(style.width) || 400, Number(style.height) || 400) * 0.45, lineHeight: 1 }}>{emoji || "🍽️"}</span>
      </div>
    );
  return (
    <div style={{ ...style, overflow: "hidden", position: style.position ?? "relative" }}>
      <img
        src={src}
        alt=""
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: `${a.x}% ${a.y}%`,
          transform: `scale(${a.zoom})`,
          transformOrigin: `${a.x}% ${a.y}%`,
          filter: a.cerah ? "brightness(1.05) saturate(1.25) contrast(1.06)" : undefined,
        }}
      />
    </div>
  );
}

function Merek({ d, s, warna, rata = "left", besar = 1 }: { d: Desain; s: number; warna: string; rata?: "left" | "center"; besar?: number }) {
  if (!d.usaha && !d.logo) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 * s, justifyContent: rata === "center" ? "center" : "flex-start", color: warna }}>
      {d.logo && <img src={d.logo} alt="" style={{ width: 84 * s * besar, height: 84 * s * besar, borderRadius: "50%", objectFit: "cover", background: "#fff", boxShadow: "0 0 0 4px rgba(255,255,255,.85)" }} />}
      {d.usaha && <span style={{ fontFamily: JUDUL, fontWeight: 800, fontSize: 40 * s * besar, letterSpacing: -0.5 * s, lineHeight: 1.05 }}>{d.usaha}</span>}
    </div>
  );
}

const ikonWA = (u: number) => (
  <svg width={u} height={u} viewBox="0 0 24 24" fill="#fff" aria-hidden>
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.4.6-.3.3c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.2.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4Z" />
  </svg>
);

/** Tombol WA + akun IG: cara pesan harus selalu jelas. */
function Kontak({ d, s, warna, ukuran = 36 }: { d: Desain; s: number; warna: string; ukuran?: number }) {
  const u = ukuran * s;
  if (!d.wa && !d.ig) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22 * s, flexWrap: "wrap" }}>
      {d.wa && (
        <span style={{ display: "inline-flex", alignItems: "center", gap: u * 0.4, background: "#1DA851", color: "#fff", fontFamily: TEKS, fontWeight: 800, fontSize: u, padding: `${u * 0.42}px ${u * 0.85}px`, borderRadius: 999, boxShadow: "0 6px 18px rgba(0,0,0,.18)" }}>
          {ikonWA(u * 1.15)}
          {tampilWA(d.wa)}
        </span>
      )}
      {d.ig && <span style={{ fontFamily: TEKS, fontWeight: 700, fontSize: u * 0.85, color: warna }}>@{d.ig.replace(/^@/, "")}</span>}
    </div>
  );
}

function KodeQR({ qr, s, ukuran = 190, warna }: { qr: string | null; s: number; ukuran?: number; warna: string }) {
  if (!qr) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 * s, flexShrink: 0 }}>
      <div style={{ background: "#fff", padding: 10 * s, borderRadius: 20 * s, boxShadow: "0 6px 18px rgba(0,0,0,.15)" }}>
        <img src={qr} alt="" style={{ width: ukuran * s, height: ukuran * s, display: "block" }} />
      </div>
      <span style={{ fontFamily: TEKS, fontWeight: 800, fontSize: 22 * s, color: warna, whiteSpace: "nowrap" }}>Scan untuk pesan</span>
    </div>
  );
}

function Pil({ teks, bg, fg, s, ukuran = 30, putar = 0 }: { teks: string; bg: string; fg: string; s: number; ukuran?: number; putar?: number }) {
  if (!teks) return null;
  return (
    <span style={{ display: "inline-block", alignSelf: "flex-start", background: bg, color: fg, fontFamily: TEKS, fontWeight: 800, fontSize: ukuran * s, padding: `${ukuran * 0.32 * s}px ${ukuran * 0.85 * s}px`, borderRadius: 999, textTransform: "uppercase", letterSpacing: 1.5 * s, transform: putar ? `rotate(${putar}deg)` : undefined, whiteSpace: "nowrap" }}>
      {teks}
    </span>
  );
}

/** Stiker harga bulat, dengan harga coret kecil di atasnya bila ada. */
function StikerHarga({ harga, coret, t, s, ukuran = 250 }: { harga: number; coret?: number; t: Tema; s: number; ukuran?: number }) {
  if (!(harga > 0)) return null;
  const teks = rupiah(harga).replace("Rp", "");
  const u = ukuran * s;
  return (
    <div style={{ width: u, height: u, borderRadius: "50%", background: t.aksen, color: t.aksenTeks, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: "rotate(-8deg)", boxShadow: "0 12px 30px rgba(0,0,0,.25)", border: `${8 * s}px solid #fff`, boxSizing: "border-box", fontFamily: JUDUL, lineHeight: 1 }}>
      {coret ? <span style={{ fontSize: u * 0.13, fontWeight: 700, textDecoration: "line-through", opacity: 0.75 }}>{rupiah(coret)}</span> : <span style={{ fontSize: u * 0.13, fontWeight: 800 }}>CUMA</span>}
      <span style={{ fontSize: u * 0.11, fontWeight: 800, marginTop: u * 0.02 }}>Rp</span>
      <span style={{ fontSize: ukuranMuat(teks, u * 0.3, 5), fontWeight: 800, letterSpacing: -1 * s }}>{teks}</span>
    </div>
  );
}

const dasar = (w: number, h: number, bg: string, fg: string): CSSProperties => ({ width: w, height: h, position: "relative", overflow: "hidden", boxSizing: "border-box", background: bg, color: fg, fontFamily: TEKS });
const H1 = (teks: string, ukuran: number, muat: number, extra: CSSProperties = {}) => (
  <h1 style={{ fontFamily: JUDUL, fontWeight: 800, fontSize: ukuranMuat(teks, ukuran, muat), lineHeight: 0.98, letterSpacing: "-0.02em", margin: 0, textWrap: "balance", ...extra }}>{teks}</h1>
);

/** Baris info tambahan sesuai tujuan (tanggal PO, hemat paket, dsb) untuk template umum. */
function InfoTujuan({ d, s, warna }: { d: Desain; s: number; warna: string }) {
  const baris: string[] = [];
  if (d.tujuan === "po") {
    if (tanggalPendek(d.poTutup)) baris.push(`🗓️ PO tutup ${tanggalPendek(d.poTutup)}`);
    if (tanggalPendek(d.poAmbil)) baris.push(`🛵 Ambil ${tanggalPendek(d.poAmbil)}`);
  }
  if (d.tujuan === "paket") {
    const { hemat } = hitungPaket(d.item, d.hargaPaket);
    const isi = d.item.filter((i) => i.nama).map((i) => i.nama);
    if (isi.length) baris.push(`Isi: ${isi.slice(0, 4).join(" + ")}${isi.length > 4 ? " + …" : ""}`);
    if (hemat) baris.push(`Hemat ${rupiah(hemat)}`);
  }
  if (d.tujuan === "promo") {
    const p = persenDiskon(d.hargaNormal, utama(d).harga);
    if (p) baris.push(`Hemat ${p}%`);
  }
  if (!baris.length) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 * s }}>
      {baris.map((b) => <span key={b} style={{ fontSize: 32 * s, fontWeight: 700, color: warna }}>{b}</span>)}
    </div>
  );
}

// ───────────────────────── Template media sosial ─────────────────────────

function Sorot({ d, t, w, h, qr }: P) {
  const s = w / 1080;
  const r = h / w;
  const fotoH = h * (r > 1.5 ? 0.58 : r > 1.15 ? 0.52 : 0.47);
  const m = utama(d);
  const judul = d.judul || m.nama;
  return (
    <div style={dasar(w, h, t.bg, t.fg)}>
      <Foto src={fotoPertama(d)} d={d} emoji={m.emoji} latar={t.lembut} style={{ position: "absolute", top: 0, left: 0, width: w, height: fotoH + 80 * s }} />
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 260 * s, background: "linear-gradient(180deg, rgba(0,0,0,.5), rgba(0,0,0,0))" }} />
      <div style={{ position: "absolute", top: fotoH - 30 * s, left: -0.15 * w, width: 1.3 * w, height: 400 * s, borderRadius: "50% 50% 0 0", background: t.bg }} />
      <div style={{ position: "absolute", top: 56 * s, left: 64 * s, right: 64 * s }}><Merek d={d} s={s} warna="#fff" /></div>
      <div style={{ position: "absolute", right: 60 * s, top: fotoH - 200 * s }}>
        <StikerHarga harga={hargaUtama(d)} coret={d.tujuan === "promo" && d.hargaNormal > m.harga ? d.hargaNormal : d.tujuan === "paket" ? hitungPaket(d.item, d.hargaPaket).hemat ? hitungPaket(d.item, d.hargaPaket).total : undefined : undefined} t={t} s={s} ukuran={r > 1.5 ? 280 : 250} />
      </div>
      <div style={{ position: "absolute", left: 70 * s, right: 70 * s, top: fotoH + 50 * s, bottom: (r > 1.5 ? 120 : 64) * s, display: "flex", flexDirection: "column", gap: 20 * s }}>
        <Pil teks={d.badge} bg={t.aksen} fg={t.aksenTeks} s={s} />
        {H1(judul, r > 1.5 ? 118 : r > 1.15 ? 100 : 88, 14, { maxWidth: "88%" })}
        {d.sub && <p style={{ margin: 0, fontSize: (r > 1.5 ? 42 : 36) * s, fontWeight: 600, opacity: 0.92, lineHeight: 1.25 }}>{d.sub}</p>}
        <InfoTujuan d={d} s={s} warna={t.fg} />
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 * s }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 * s }}>
            {d.ajakan && <span style={{ fontFamily: SKRIP, fontSize: 54 * s, fontWeight: 700, color: t.aksen, lineHeight: 1 }}>{d.ajakan}</span>}
            <Kontak d={d} s={s} warna={t.fg} />
          </div>
          <KodeQR qr={qr} s={s} ukuran={r > 1.15 ? 170 : 140} warna={t.fg} />
        </div>
      </div>
    </div>
  );
}

function Penuh({ d, t, w, h, qr }: P) {
  const s = w / 1080;
  const r = h / w;
  const m = utama(d);
  return (
    <div style={dasar(w, h, "#111", "#fff")}>
      <Foto src={fotoPertama(d)} d={d} emoji={m.emoji} latar={t.bg} style={{ position: "absolute", inset: 0, width: w, height: h }} />
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 42%, rgba(0,0,0,.6) 66%, rgba(0,0,0,.92) 100%)" }} />
      <div style={{ position: "absolute", top: 60 * s, left: 64 * s, right: 64 * s, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20 * s }}>
        <Merek d={d} s={s} warna="#fff" />
        <Pil teks={d.badge} bg={t.aksen} fg={t.aksenTeks} s={s} ukuran={28} />
      </div>
      <div style={{ position: "absolute", left: 70 * s, right: 70 * s, bottom: (r > 1.5 ? 150 : 70) * s, display: "flex", flexDirection: "column", gap: 18 * s }}>
        {d.ajakan && <span style={{ fontFamily: SKRIP, fontSize: 60 * s, fontWeight: 700, color: t.aksen, lineHeight: 1 }}>{d.ajakan}</span>}
        {H1(d.judul || m.nama, r > 1.5 ? 132 : 112, 14)}
        {d.sub && <p style={{ margin: 0, fontSize: 40 * s, fontWeight: 600, opacity: 0.95 }}>{d.sub}</p>}
        <InfoTujuan d={d} s={s} warna="#fff" />
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 * s, marginTop: 12 * s }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 18 * s }}>
            {hargaUtama(d) > 0 && (
              <div style={{ display: "flex", alignItems: "baseline", gap: 18 * s }}>
                <span style={{ background: t.aksen, color: t.aksenTeks, fontFamily: JUDUL, fontSize: 76 * s, fontWeight: 800, padding: `${4 * s}px ${30 * s}px`, borderRadius: 22 * s }}>{rupiah(hargaUtama(d))}</span>
                {d.tujuan === "promo" && d.hargaNormal > m.harga && <span style={{ fontSize: 44 * s, fontWeight: 700, textDecoration: "line-through", opacity: 0.8 }}>{rupiah(d.hargaNormal)}</span>}
              </div>
            )}
            <Kontak d={d} s={s} warna="#fff" />
          </div>
          <KodeQR qr={qr} s={s} ukuran={150} warna="#fff" />
        </div>
      </div>
    </div>
  );
}

const pola = (warna: string, s: number): CSSProperties => ({ backgroundImage: `radial-gradient(${warna} ${3 * s}px, transparent ${3.5 * s}px)`, backgroundSize: `${44 * s}px ${44 * s}px` });

function Polaroid({ d, t, w, h, qr }: P) {
  const s = w / 1080;
  const r = h / w;
  const m = utama(d);
  const kartu = (r > 1.5 ? 760 : r > 1.15 ? 640 : 520) * s;
  const testi = d.tujuan === "testimoni";
  return (
    <div style={{ ...dasar(w, h, t.lembut, "#2a211c"), ...pola(t.tegas + "22", s), display: "flex", flexDirection: "column", alignItems: "center", padding: `${(r > 1.5 ? 110 : 60) * s}px ${70 * s}px`, gap: (r > 1.15 ? 34 : 22) * s, textAlign: "center" }}>
      <Merek d={d} s={s} warna={t.tegas} rata="center" />
      <div style={{ position: "relative", background: "#fff", padding: `${26 * s}px ${26 * s}px ${testi ? 26 * s : 90 * s}px`, transform: "rotate(-3deg)", boxShadow: "0 22px 50px rgba(60,30,10,.25)", borderRadius: 6 * s }}>
        <div style={{ position: "absolute", top: -26 * s, left: "50%", width: 220 * s, height: 56 * s, marginLeft: -110 * s, background: t.aksen, opacity: 0.85, transform: "rotate(4deg)" }} />
        <Foto src={fotoPertama(d)} d={d} emoji={m.emoji} latar={t.lembut} style={{ width: kartu, height: kartu * (testi ? 0.8 : 1) }} />
        {!testi && <span style={{ position: "absolute", left: 0, right: 0, bottom: 18 * s, fontFamily: SKRIP, fontSize: ukuranMuat(m.nama, 64 * s, 18), fontWeight: 700, color: "#3a2a20" }}>{m.nama}</span>}
      </div>
      {testi ? (
        <>
          <p style={{ margin: 0, fontFamily: SKRIP, fontWeight: 700, fontSize: ukuranMuat(d.testimoni, (r > 1.15 ? 66 : 56) * s, 70), lineHeight: 1.15, color: "#2a211c" }}>“{d.testimoni || "Enak banget, pasti pesan lagi!"}”</p>
          <span style={{ fontSize: 34 * s, fontWeight: 700, color: t.tegas }}>★★★★★ · {d.pemberi || "Pelanggan"}</span>
        </>
      ) : (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 * s, alignItems: "center" }}>
            {H1(d.judul || m.nama, r > 1.15 ? 96 : 80, 16, { color: t.tegas })}
            {d.sub && <p style={{ margin: 0, fontSize: 36 * s, fontWeight: 600, color: "#4a3a30" }}>{d.sub}</p>}
          </div>
          {hargaUtama(d) > 0 && <span style={{ fontFamily: JUDUL, fontSize: 80 * s, fontWeight: 800, color: t.tegas, lineHeight: 1 }}>{rupiah(hargaUtama(d))}</span>}
        </>
      )}
      <div style={{ flex: 1 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 30 * s }}>
        <Kontak d={d} s={s} warna={t.tegas} />
        <KodeQR qr={qr} s={s} ukuran={120} warna={t.tegas} />
      </div>
    </div>
  );
}

function Klasik({ d, t, w, h, qr }: P) {
  const s = w / 1080;
  const r = h / w;
  const m = utama(d);
  const foto = (r > 1.5 ? 620 : r > 1.15 ? 500 : 360) * s;
  return (
    <div style={{ ...dasar(w, h, t.bg, t.fg), padding: `${(r > 1.5 ? 110 : 70) * s}px ${80 * s}px`, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", justifyContent: "space-between" }}>
      <div style={{ position: "absolute", inset: 30 * s, border: `${5 * s}px solid ${t.aksen}`, borderRadius: 30 * s }} />
      <div style={{ position: "absolute", inset: 46 * s, border: `${2 * s}px solid ${t.fg}`, borderRadius: 22 * s, opacity: 0.35 }} />
      <div style={{ position: "relative" }}><Merek d={d} s={s} warna={t.fg} rata="center" /></div>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 22 * s }}>
        <Pil teks={d.badge} bg={t.aksen} fg={t.aksenTeks} s={s} ukuran={28} />
        {H1(d.judul || m.nama, r > 1.5 ? 120 : 96, 14)}
        <Foto src={fotoPertama(d)} d={d} emoji={m.emoji} latar={t.lembut} style={{ width: foto, height: foto, borderRadius: 40 * s, border: `${10 * s}px solid ${t.fg}` }} />
        {d.sub && <p style={{ fontSize: 38 * s, fontWeight: 600, margin: 0, maxWidth: "90%" }}>{d.sub}</p>}
        <InfoTujuan d={d} s={s} warna={t.fg} />
        {hargaUtama(d) > 0 && <p style={{ fontFamily: JUDUL, fontSize: (r > 1.5 ? 100 : 78) * s, fontWeight: 800, color: t.aksen, margin: 0, lineHeight: 1 }}>{rupiah(hargaUtama(d))}</p>}
      </div>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 26 * s }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 * s }}>
          {d.ajakan && <span style={{ fontFamily: SKRIP, fontSize: 50 * s, fontWeight: 700, color: t.aksen, lineHeight: 1 }}>{d.ajakan}</span>}
          <Kontak d={d} s={s} warna={t.fg} />
        </div>
        <KodeQR qr={qr} s={s} ukuran={120} warna={t.fg} />
      </div>
    </div>
  );
}

function Coret({ d, t, w, h, qr }: P) {
  const s = w / 1080;
  const r = h / w;
  const m = utama(d);
  const p = persenDiskon(d.hargaNormal, m.harga);
  const foto = (r > 1.5 ? 640 : r > 1.15 ? 500 : 380) * s;
  return (
    <div style={{ ...dasar(w, h, t.bg, t.fg), display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: `${(r > 1.5 ? 110 : 60) * s}px ${70 * s}px`, justifyContent: "space-between" }}>
      <div style={{ position: "absolute", inset: 0, background: `repeating-conic-gradient(from 0deg at 50% 46%, ${t.fg}12 0deg 9deg, transparent 9deg 18deg)` }} />
      <div style={{ position: "relative", width: "100%" }}><Merek d={d} s={s} warna={t.fg} rata="center" /></div>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 * s }}>
        <Pil teks={d.badge || "Promo"} bg={t.aksen} fg={t.aksenTeks} s={s} ukuran={40} putar={-3} />
        {H1(d.judul || "Promo " + m.nama, r > 1.5 ? 120 : 100, 14)}
        <div style={{ position: "relative" }}>
          <Foto src={fotoPertama(d)} d={d} emoji={m.emoji} latar={t.lembut} style={{ width: foto, height: foto, borderRadius: "50%", border: `${12 * s}px solid ${t.aksen}` }} />
          {p > 0 && (
            <div style={{ position: "absolute", top: -10 * s, right: -40 * s, width: 210 * s, height: 210 * s, borderRadius: "50%", background: "#fff", color: t.tegas, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: "rotate(12deg)", boxShadow: "0 10px 30px rgba(0,0,0,.25)", fontFamily: JUDUL, lineHeight: 0.95 }}>
              <span style={{ fontSize: 32 * s, fontWeight: 800 }}>HEMAT</span>
              <span style={{ fontSize: 82 * s, fontWeight: 800 }}>{p}%</span>
            </div>
          )}
        </div>
        {d.hargaNormal > m.harga && <p style={{ margin: 0, fontSize: 56 * s, fontWeight: 700, textDecoration: "line-through", textDecorationThickness: 6 * s, opacity: 0.8 }}>{rupiah(d.hargaNormal)}</p>}
        {m.harga > 0 && <p style={{ margin: 0, fontFamily: JUDUL, fontSize: (r > 1.5 ? 160 : 130) * s, fontWeight: 800, lineHeight: 0.9, color: t.aksen }}>{rupiah(m.harga)}</p>}
        {d.sub && <p style={{ margin: 0, fontSize: 36 * s, fontWeight: 600 }}>{d.sub}</p>}
      </div>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 26 * s }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 * s }}>
          {d.ajakan && <span style={{ fontSize: 36 * s, fontWeight: 800 }}>{d.ajakan}</span>}
          <Kontak d={d} s={s} warna={t.fg} />
        </div>
        <KodeQR qr={qr} s={s} ukuran={120} warna={t.fg} />
      </div>
    </div>
  );
}

function Po({ d, t, w, h, qr }: P) {
  const s = w / 1080;
  const r = h / w;
  const m = utama(d);
  const fotoH = (r > 1.5 ? 780 : r > 1.15 ? 420 : 300) * s;
  const rows = [
    ["🗓️", "PO ditutup", tanggalPendek(d.poTutup)],
    ["🛵", "Ambil / antar", tanggalPendek(d.poAmbil)],
    ["⏳", "Kuota", d.kuota],
  ].filter((x) => x[2]);
  return (
    <div style={{ ...dasar(w, h, t.lembut, "#231a14"), display: "flex", flexDirection: "column" }}>
      <div style={{ background: t.bg, color: t.fg, padding: `${(r > 1.5 ? 100 : 54) * s}px ${70 * s}px ${50 * s}px`, display: "flex", flexDirection: "column", gap: 16 * s }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Merek d={d} s={s} warna={t.fg} />
          <span style={{ border: `${5 * s}px solid ${t.aksen}`, color: t.aksen, fontFamily: JUDUL, fontWeight: 800, fontSize: 44 * s, padding: `${4 * s}px ${22 * s}px`, borderRadius: 14 * s, transform: "rotate(-4deg)", letterSpacing: 2 * s }}>OPEN PO</span>
        </div>
        {H1(d.judul || "Open PO " + m.nama, r > 1.5 ? 112 : 92, 16)}
        {d.sub && <p style={{ margin: 0, fontSize: 36 * s, fontWeight: 600, opacity: 0.92 }}>{d.sub}</p>}
      </div>
      <div style={{ flex: 1, padding: `${44 * s}px ${70 * s}px ${(r > 1.5 ? 110 : 54) * s}px`, display: "flex", flexDirection: "column", gap: 30 * s }}>
        <div style={{ display: "flex", gap: 34 * s, alignItems: "stretch" }}>
          <Foto src={fotoPertama(d)} d={d} emoji={m.emoji} latar="#fff" style={{ width: r > 1.15 ? fotoH * 0.9 : fotoH * 1.2, height: fotoH, borderRadius: 34 * s, flexShrink: 0 }} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 22 * s }}>
            {rows.map(([ik, label, nilai]) => (
              <div key={label} style={{ display: "flex", gap: 16 * s, alignItems: "center" }}>
                <span style={{ fontSize: 46 * s }}>{ik}</span>
                <div>
                  <div style={{ fontSize: 26 * s, fontWeight: 700, opacity: 0.65, textTransform: "uppercase", letterSpacing: 1 * s }}>{label}</div>
                  <div style={{ fontSize: 40 * s, fontWeight: 800, color: t.tegas }}>{nilai}</div>
                </div>
              </div>
            ))}
            {m.harga > 0 && <div style={{ fontFamily: JUDUL, fontSize: 84 * s, fontWeight: 800, color: t.tegas, lineHeight: 1 }}>{rupiah(m.harga)}</div>}
          </div>
        </div>
        <div style={{ background: "#fff", borderRadius: 30 * s, padding: `${26 * s}px ${30 * s}px`, display: "flex", justifyContent: "space-between", gap: 14 * s }}>
          {["Chat WA, sebut menu & jumlah", "Bayar DP / lunas", "Ambil sesuai jadwal"].map((x, i) => (
            <div key={x} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 8 * s }}>
              <span style={{ width: 54 * s, height: 54 * s, borderRadius: "50%", background: t.bg, color: t.fg, display: "grid", placeItems: "center", fontWeight: 800, fontSize: 30 * s }}>{i + 1}</span>
              <span style={{ fontSize: 26 * s, fontWeight: 700, lineHeight: 1.2 }}>{x}</span>
            </div>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 20 * s }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 * s }}>
            {d.ajakan && <span style={{ fontFamily: SKRIP, fontSize: 54 * s, fontWeight: 700, color: t.tegas, lineHeight: 1 }}>{d.ajakan}</span>}
            <Kontak d={d} s={s} warna={t.tegas} />
          </div>
          <KodeQR qr={qr} s={s} ukuran={150} warna={t.tegas} />
        </div>
      </div>
    </div>
  );
}

function Daftar({ d, t, w, h, qr, daftar }: P) {
  const s = w / 1080;
  const r = h / w;
  const items = (d.item.filter((i) => i.nama).length > 1 ? d.item : daftar.length ? daftar : d.item).filter((i) => i.nama);
  const maks = r > 1.5 ? 8 : r > 1.15 ? 5 : 4;
  const tampil = items.slice(0, maks);
  const baris = Math.max(tampil.length, 3);
  const tinggiBaris = Math.min(r > 1.5 ? 200 : 150, (r > 1.5 ? 1060 : r > 1.15 ? 640 : 470) / baris) * s;
  const paket = d.tujuan === "paket";
  const { total, hemat } = hitungPaket(d.item, d.hargaPaket);
  return (
    <div style={{ ...dasar(w, h, t.bg, t.fg), padding: `${(r > 1.5 ? 110 : 60) * s}px ${64 * s}px`, display: "flex", flexDirection: "column", gap: 28 * s }}>
      <Merek d={d} s={s} warna={t.fg} />
      <div style={{ display: "flex", flexDirection: "column", gap: 12 * s }}>
        {d.badge && <span style={{ fontFamily: SKRIP, fontSize: 56 * s, fontWeight: 700, color: t.aksen, lineHeight: 1 }}>{d.badge}</span>}
        {H1(d.judul || "Menu Hari Ini", r > 1.15 ? 104 : 88, 16)}
        {d.sub && <p style={{ margin: 0, fontSize: 34 * s, fontWeight: 600, opacity: 0.9 }}>{d.sub}</p>}
      </div>
      <div style={{ background: t.lembut, color: "#231a14", borderRadius: 36 * s, padding: `${18 * s}px ${30 * s}px`, display: "flex", flexDirection: "column" }}>
        {tampil.map((m, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 22 * s, height: tinggiBaris, borderBottom: i < tampil.length - 1 ? `${3 * s}px dashed rgba(0,0,0,.12)` : undefined }}>
            <Foto src={m.foto} d={{ ...d, foto: { ...d.foto, zoom: 1, x: 50, y: 50 } }} emoji={m.emoji} latar="#fff" style={{ width: tinggiBaris * 0.76, height: tinggiBaris * 0.76, borderRadius: 22 * s, flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: ukuranMuat(m.nama, Math.min(46, tinggiBaris / s / 2.6) * s, 18), fontWeight: 800, lineHeight: 1.1 }}>{m.nama}</span>
            {!paket && m.harga > 0 && <span style={{ fontFamily: JUDUL, fontSize: Math.min(48, tinggiBaris / s / 2.5) * s, fontWeight: 800, color: t.tegas, whiteSpace: "nowrap" }}>{rupiah(m.harga)}</span>}
            {paket && <span style={{ fontSize: 40 * s, color: t.tegas }}>✓</span>}
          </div>
        ))}
        {items.length > maks && <p style={{ margin: `${10 * s}px 0`, fontSize: 28 * s, fontWeight: 700, opacity: 0.6 }}>+{items.length - maks} menu lainnya, tanya via WA</p>}
      </div>
      {paket && d.hargaPaket > 0 && (
        <div style={{ display: "flex", alignItems: "baseline", gap: 20 * s }}>
          <span style={{ fontFamily: JUDUL, fontSize: 92 * s, fontWeight: 800, color: t.aksen, lineHeight: 1 }}>{rupiah(d.hargaPaket)}</span>
          {hemat > 0 && <span style={{ fontSize: 40 * s, fontWeight: 700, textDecoration: "line-through", opacity: 0.75 }}>{rupiah(total)}</span>}
        </div>
      )}
      <div style={{ flex: 1 }} />
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 20 * s }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 * s }}>
          {d.ajakan && <span style={{ fontSize: 34 * s, fontWeight: 800 }}>{d.ajakan}</span>}
          <Kontak d={d} s={s} warna={t.fg} />
        </div>
        <KodeQR qr={qr} s={s} ukuran={140} warna={t.fg} />
      </div>
    </div>
  );
}

function Kisi({ d, t, w, h, qr, daftar }: P) {
  const s = w / 1080;
  const r = h / w;
  const items = (d.item.filter((i) => i.nama).length > 1 ? d.item : daftar.length ? daftar : d.item).filter((i) => i.nama);
  const maks = r > 1.5 ? 6 : 4;
  const tampil = items.slice(0, maks);
  const kolom = 2;
  return (
    <div style={{ ...dasar(w, h, t.lembut, "#231a14"), padding: `${(r > 1.5 ? 110 : 56) * s}px ${56 * s}px`, display: "flex", flexDirection: "column", gap: 26 * s }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Merek d={d} s={s} warna={t.tegas} />
        <Pil teks={d.badge} bg={t.bg} fg={t.fg} s={s} ukuran={26} />
      </div>
      {H1(d.judul || "Menu Hari Ini", r > 1.15 ? 100 : 84, 16, { color: t.tegas })}
      <div style={{ flex: 1, display: "grid", gridTemplateColumns: `repeat(${kolom}, 1fr)`, gridAutoRows: "1fr", gap: 22 * s, minHeight: 0 }}>
        {tampil.map((m, i) => (
          <div key={i} style={{ position: "relative", borderRadius: 30 * s, overflow: "hidden", background: "#fff" }}>
            <Foto src={m.foto} d={{ ...d, foto: { ...d.foto, zoom: 1, x: 50, y: 50 } }} emoji={m.emoji} latar={t.lembut} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
            <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: `${40 * s}px ${22 * s}px ${18 * s}px`, background: "linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,.78))", color: "#fff" }}>
              <div style={{ fontSize: ukuranMuat(m.nama, 36 * s, 16), fontWeight: 800, lineHeight: 1.1 }}>{m.nama}</div>
              {m.harga > 0 && <div style={{ fontFamily: JUDUL, fontSize: 38 * s, fontWeight: 800, color: t.aksen }}>{rupiah(m.harga)}</div>}
            </div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20 * s }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 * s }}>
          {d.ajakan && <span style={{ fontFamily: SKRIP, fontSize: 50 * s, fontWeight: 700, color: t.tegas, lineHeight: 1 }}>{d.ajakan}</span>}
          <Kontak d={d} s={s} warna={t.tegas} />
        </div>
        <KodeQR qr={qr} s={s} ukuran={120} warna={t.tegas} />
      </div>
    </div>
  );
}

function Paket({ d, t, w, h, qr }: P) {
  const s = w / 1080;
  const r = h / w;
  const { total, hemat } = hitungPaket(d.item, d.hargaPaket);
  const isi = d.item.filter((i) => i.nama);
  const fotoH = (r > 1.5 ? 920 : r > 1.15 ? 500 : 380) * s;
  return (
    <div style={{ ...dasar(w, h, t.lembut, "#231a14"), display: "flex", flexDirection: "column" }}>
      <div style={{ position: "relative" }}>
        <Foto src={fotoPertama(d)} d={d} emoji={isi[0]?.emoji || "🎁"} latar={t.bg} style={{ width: w, height: fotoH }} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,.45), rgba(0,0,0,0) 35%)" }} />
        <div style={{ position: "absolute", top: (r > 1.5 ? 90 : 50) * s, left: 64 * s, right: 64 * s }}><Merek d={d} s={s} warna="#fff" /></div>
        {hemat > 0 && (
          <div style={{ position: "absolute", right: 0, bottom: 50 * s, background: t.aksen, color: t.aksenTeks, fontFamily: JUDUL, fontWeight: 800, fontSize: 46 * s, padding: `${14 * s}px ${40 * s}px ${14 * s}px ${50 * s}px`, borderRadius: `${50 * s}px 0 0 ${50 * s}px`, boxShadow: "0 8px 24px rgba(0,0,0,.2)" }}>Hemat {rupiah(hemat)}</div>
        )}
      </div>
      <div style={{ flex: 1, padding: `${44 * s}px ${64 * s}px ${(r > 1.5 ? 110 : 54) * s}px`, display: "flex", flexDirection: "column", gap: 22 * s }}>
        <Pil teks={d.badge} bg={t.bg} fg={t.fg} s={s} ukuran={26} />
        {H1(d.judul || "Paket Hemat", r > 1.15 ? 100 : 84, 16, { color: t.tegas })}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14 * s }}>
          {isi.slice(0, 8).map((i, k) => (
            <span key={k} style={{ background: "#fff", borderRadius: 999, padding: `${10 * s}px ${24 * s}px`, fontSize: 32 * s, fontWeight: 700, boxShadow: "0 2px 8px rgba(0,0,0,.06)" }}>
              <span style={{ color: t.tegas }}>✓</span> {i.nama}
            </span>
          ))}
        </div>
        {d.sub && <p style={{ margin: 0, fontSize: 34 * s, fontWeight: 600, color: "#4a3a30" }}>{d.sub}</p>}
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 20 * s }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 * s }}>
            {d.hargaPaket > 0 && (
              <div style={{ display: "flex", alignItems: "baseline", gap: 18 * s }}>
                <span style={{ fontFamily: JUDUL, fontSize: 96 * s, fontWeight: 800, color: t.tegas, lineHeight: 1 }}>{rupiah(d.hargaPaket)}</span>
                {hemat > 0 && <span style={{ fontSize: 40 * s, fontWeight: 700, textDecoration: "line-through", opacity: 0.6 }}>{rupiah(total)}</span>}
              </div>
            )}
            <Kontak d={d} s={s} warna={t.tegas} />
          </div>
          <KodeQR qr={qr} s={s} ukuran={140} warna={t.tegas} />
        </div>
      </div>
    </div>
  );
}

function Chat({ d, t, w, h, qr }: P) {
  const s = w / 1080;
  const r = h / w;
  const m = utama(d);
  const teks = d.testimoni || "Kak, risolnya enak banget! Anak-anak sampai rebutan. Minggu depan pesan lagi ya 😍";
  return (
    <div style={{ ...dasar(w, h, "#EFE7DD", "#111"), ...pola("rgba(120,90,60,.10)", s), padding: `${(r > 1.5 ? 110 : 56) * s}px ${60 * s}px`, display: "flex", flexDirection: "column", gap: 28 * s }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Merek d={d} s={s} warna={t.tegas} />
        <span style={{ fontSize: 46 * s, color: "#F5A400", letterSpacing: 4 * s }}>★★★★★</span>
      </div>
      {H1(d.judul || "Kata Mereka", r > 1.15 ? 104 : 88, 16, { color: t.tegas })}
      <div style={{ display: "flex", flexDirection: "column", gap: 22 * s, flex: 1, justifyContent: "center" }}>
        <div style={{ alignSelf: "flex-start", maxWidth: "86%", background: "#fff", borderRadius: `${8 * s}px ${36 * s}px ${36 * s}px ${36 * s}px`, padding: `${26 * s}px ${34 * s}px ${18 * s}px`, boxShadow: "0 2px 6px rgba(0,0,0,.08)" }}>
          <div style={{ fontSize: 30 * s, fontWeight: 800, color: "#C2185B", marginBottom: 8 * s }}>{d.pemberi || "Pelanggan"}</div>
          <div style={{ fontSize: ukuranMuat(teks, (r > 1.15 ? 50 : 44) * s, 90), fontWeight: 500, lineHeight: 1.3 }}>{teks}</div>
          <div style={{ textAlign: "right", fontSize: 24 * s, opacity: 0.5, marginTop: 6 * s }}>12.30</div>
        </div>
        <div style={{ alignSelf: "flex-end", maxWidth: "70%", background: "#D9FDD3", borderRadius: `${36 * s}px ${8 * s}px ${36 * s}px ${36 * s}px`, padding: `${22 * s}px ${30 * s}px ${14 * s}px`, boxShadow: "0 2px 6px rgba(0,0,0,.08)" }}>
          <div style={{ fontSize: 40 * s, lineHeight: 1.3 }}>Makasih banyak kak, ditunggu orderan berikutnya 🙏</div>
          <div style={{ textAlign: "right", fontSize: 24 * s, color: "#3A8DDE", marginTop: 4 * s }}>12.32 ✓✓</div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 26 * s, background: t.bg, color: t.fg, borderRadius: 36 * s, padding: 26 * s }}>
        <Foto src={fotoPertama(d)} d={d} emoji={m.emoji} latar={t.lembut} style={{ width: 170 * s, height: 170 * s, borderRadius: 26 * s, flexShrink: 0 }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 * s, minWidth: 0 }}>
          <span style={{ fontSize: ukuranMuat(m.nama, 46 * s, 16), fontWeight: 800, lineHeight: 1.1 }}>{m.nama}</span>
          {m.harga > 0 && <span style={{ fontFamily: JUDUL, fontSize: 46 * s, fontWeight: 800, color: t.aksen }}>{rupiah(m.harga)}</span>}
          <Kontak d={d} s={s} warna={t.fg} ukuran={28} />
        </div>
        <KodeQR qr={qr} s={s} ukuran={110} warna={t.fg} />
      </div>
    </div>
  );
}

function Kutipan({ d, t, w, h, qr }: P) {
  const s = w / 1080;
  const r = h / w;
  const m = utama(d);
  const teks = d.testimoni || "Enak banget, anak-anak sampai minta tambah. Pasti order lagi!";
  return (
    <div style={{ ...dasar(w, h, t.bg, t.fg), padding: `${(r > 1.5 ? 120 : 70) * s}px ${76 * s}px`, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Merek d={d} s={s} warna={t.fg} />
        <span style={{ fontSize: 44 * s, color: t.aksen, letterSpacing: 4 * s }}>★★★★★</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 26 * s }}>
        <span style={{ fontFamily: JUDUL, fontSize: 300 * s, lineHeight: 0.5, fontWeight: 800, color: t.aksen, height: 130 * s }}>“</span>
        <p style={{ margin: 0, fontFamily: JUDUL, fontSize: ukuranMuat(teks, (r > 1.5 ? 84 : 70) * s, 60), fontWeight: 700, lineHeight: 1.18, letterSpacing: "-0.01em" }}>{teks}</p>
        <p style={{ margin: 0, fontSize: 38 * s, fontWeight: 600, opacity: 0.85 }}>— {d.pemberi || "Pelanggan setia"}</p>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 28 * s }}>
        <Foto src={fotoPertama(d)} d={d} emoji={m.emoji} latar={t.lembut} style={{ width: 170 * s, height: 170 * s, borderRadius: "50%", border: `${6 * s}px solid ${t.aksen}`, flexShrink: 0 }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 * s }}>
          <span style={{ fontSize: 44 * s, fontWeight: 800 }}>{m.nama}{m.harga > 0 ? ` · ${rupiah(m.harga)}` : ""}</span>
          <Kontak d={d} s={s} warna={t.fg} ukuran={30} />
        </div>
        <KodeQR qr={qr} s={s} ukuran={110} warna={t.fg} />
      </div>
    </div>
  );
}

function Pengumuman({ d, t, w, h, qr }: P) {
  const s = w / 1080;
  const r = h / w;
  const m = utama(d);
  const tgl = tanggalPendek(d.infoTanggal);
  const baru = d.infoJenis === "baru";
  return (
    <div style={{ ...dasar(w, h, t.bg, t.fg), display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: `${(r > 1.5 ? 120 : 70) * s}px ${80 * s}px`, justifyContent: "space-between" }}>
      <div style={{ position: "absolute", width: 520 * s, height: 520 * s, borderRadius: "50%", background: t.aksen, opacity: 0.9, top: -240 * s, right: -200 * s }} />
      <div style={{ position: "absolute", width: 380 * s, height: 380 * s, borderRadius: "50%", border: `${30 * s}px solid ${t.fg}`, opacity: 0.12, bottom: -150 * s, left: -130 * s }} />
      <div style={{ position: "relative", width: "100%" }}><Merek d={d} s={s} warna={t.fg} rata="center" besar={1.15} /></div>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 30 * s }}>
        {d.badge && <span style={{ fontFamily: SKRIP, fontSize: 64 * s, fontWeight: 700, color: t.aksen, lineHeight: 1 }}>{d.badge}</span>}
        {H1(d.judul || "Pengumuman", r > 1.5 ? 150 : 124, 12)}
        {baru && <Foto src={fotoPertama(d)} d={d} emoji={m.emoji} latar={t.lembut} style={{ width: (r > 1.15 ? 460 : 320) * s, height: (r > 1.15 ? 460 : 320) * s, borderRadius: "50%", border: `${10 * s}px solid ${t.aksen}` }} />}
        {baru && m.nama && <span style={{ fontSize: 50 * s, fontWeight: 800 }}>{m.nama}{m.harga > 0 ? ` · ${rupiah(m.harga)}` : ""}</span>}
        {(tgl || d.jam) && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 * s, alignItems: "center" }}>
            {tgl && <span style={{ background: t.fg, color: t.bg, fontWeight: 800, fontSize: 50 * s, padding: `${12 * s}px ${40 * s}px`, borderRadius: 999 }}>{tgl}</span>}
            {d.jam && <span style={{ fontSize: 52 * s, fontWeight: 800 }}>🕘 {d.jam}</span>}
          </div>
        )}
        {d.sub && <p style={{ margin: 0, fontSize: 40 * s, fontWeight: 600, opacity: 0.92, maxWidth: "92%" }}>{d.sub}</p>}
      </div>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 26 * s }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 * s }}>
          {d.ajakan && <span style={{ fontSize: 36 * s, fontWeight: 800 }}>{d.ajakan}</span>}
          <Kontak d={d} s={s} warna={t.fg} />
        </div>
        <KodeQR qr={qr} s={s} ukuran={120} warna={t.fg} />
      </div>
    </div>
  );
}

const SOSIAL: Record<string, (p: P) => ReactNode> = { sorot: Sorot, penuh: Penuh, polaroid: Polaroid, klasik: Klasik, coret: Coret, po: Po, daftar: Daftar, kisi: Kisi, paket: Paket, chat: Chat, kutipan: Kutipan, pengumuman: Pengumuman };

// ───────────────────────── Format cetak khusus ─────────────────────────

function Papan({ d, t, w, h, qr, daftar }: P) {
  const s = h / 1080;
  const items = (d.item.filter((i) => i.nama).length > 1 ? d.item : daftar.length ? daftar : d.item).filter((i) => i.nama).slice(0, 10);
  const m = utama(d);
  const dua = items.length > 5;
  return (
    <div style={{ ...dasar(w, h, t.bg, t.fg), display: "flex", padding: 70 * s, gap: 70 * s }}>
      <div style={{ flex: "0 0 36%", display: "flex", flexDirection: "column", gap: 26 * s, justifyContent: "space-between" }}>
        <Merek d={d} s={s * 1.3} warna={t.fg} />
        <div style={{ display: "flex", flexDirection: "column", gap: 18 * s }}>
          {d.badge && <span style={{ fontFamily: SKRIP, fontSize: 64 * s, fontWeight: 700, color: t.aksen, lineHeight: 1 }}>{d.badge}</span>}
          {H1(d.tujuan === "hariini" ? d.judul || "Menu" : "Daftar Menu", 120 * s, 12)}
          {d.sub && <p style={{ margin: 0, fontSize: 36 * s, fontWeight: 600, opacity: 0.9 }}>{d.sub}</p>}
        </div>
        <Foto src={fotoPertama(d)} d={d} emoji={m.emoji} latar={t.lembut} style={{ width: "100%", height: 380 * s, borderRadius: 36 * s }} />
      </div>
      <div style={{ flex: 1, background: t.lembut, color: "#231a14", borderRadius: 44 * s, padding: `${44 * s}px ${56 * s}px`, display: "flex", flexDirection: "column" }}>
        <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "grid", gridTemplateColumns: dua ? "1fr 1fr" : "1fr", columnGap: 56 * s, alignContent: "center" }}>
          {items.map((i, k) => (
            <div key={k} style={{ display: "flex", alignItems: "baseline", gap: 16 * s, padding: `${(dua ? 20 : 26) * s}px 0`, borderBottom: `${3 * s}px dashed rgba(0,0,0,.14)` }}>
              <span style={{ fontSize: ukuranMuat(i.nama, (dua ? 44 : 54) * s, dua ? 16 : 24), fontWeight: 800 }}>{i.nama}</span>
              <span style={{ flex: 1 }} />
              {i.harga > 0 && <span style={{ fontFamily: JUDUL, fontSize: (dua ? 46 : 56) * s, fontWeight: 800, color: t.tegas, whiteSpace: "nowrap" }}>{rupiah(i.harga)}</span>}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 26 * s }}>
          <Kontak d={d} s={s} warna={t.tegas} ukuran={38} />
          <KodeQR qr={qr} s={s} ukuran={105} warna={t.tegas} />
        </div>
      </div>
    </div>
  );
}

function Spanduk({ d, t, w, h, qr }: P) {
  const s = h / 800;
  const m = utama(d);
  return (
    <div style={{ ...dasar(w, h, t.bg, t.fg), display: "flex", alignItems: "center", padding: `${60 * s}px ${110 * s}px`, gap: 90 * s }}>
      <div style={{ position: "absolute", inset: 26 * s, border: `${8 * s}px solid ${t.aksen}`, borderRadius: 40 * s }} />
      <Foto src={fotoPertama(d)} d={d} emoji={m.emoji} latar={t.lembut} style={{ width: 600 * s, height: 600 * s, borderRadius: "50%", border: `${14 * s}px solid ${t.aksen}`, flexShrink: 0 }} />
      <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", gap: 18 * s }}>
        {d.logo && <img src={d.logo} alt="" style={{ width: 120 * s, height: 120 * s, borderRadius: "50%", objectFit: "cover", background: "#fff" }} />}
        {H1(d.usaha || d.judul || m.nama, 200 * s, 12, { lineHeight: 0.92 })}
        <p style={{ margin: 0, fontSize: 70 * s, fontWeight: 700 }}>
          {d.judul || m.nama}
          {hargaUtama(d) > 0 && d.tujuan !== "hariini" ? <span style={{ color: t.aksen }}> · {rupiah(hargaUtama(d))}</span> : null}
        </p>
        {d.sub && <p style={{ margin: 0, fontSize: 46 * s, fontWeight: 600, opacity: 0.9 }}>{d.sub}</p>}
      </div>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 26 * s }}>
        <KodeQR qr={qr} s={s} ukuran={250} warna={t.fg} />
        <Kontak d={d} s={s} warna={t.fg} ukuran={56} />
      </div>
    </div>
  );
}

function Stiker({ d, t, w, h }: P) {
  const s = w / 800;
  const m = utama(d);
  return (
    <div style={{ width: w, height: h, display: "grid", placeItems: "center", background: "transparent", fontFamily: TEKS }}>
      <div style={{ width: 770 * s, height: 770 * s, borderRadius: "50%", background: t.bg, color: t.fg, border: `${22 * s}px solid ${t.aksen}`, boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 12 * s, padding: 70 * s, position: "relative" }}>
        <div style={{ position: "absolute", inset: 22 * s, borderRadius: "50%", border: `${4 * s}px dashed ${t.fg}`, opacity: 0.4 }} />
        {d.logo ? <img src={d.logo} alt="" style={{ width: 190 * s, height: 190 * s, borderRadius: "50%", objectFit: "cover", background: "#fff" }} /> : <div style={{ fontSize: 150 * s, lineHeight: 1 }}>{m.emoji || "🍽️"}</div>}
        {H1(d.usaha || m.nama || "Nama Usaha", 92 * s, 10, { lineHeight: 1 })}
        <p style={{ fontFamily: SKRIP, fontSize: 56 * s, fontWeight: 700, margin: 0, color: t.aksen, lineHeight: 1 }}>{d.badge || m.nama}</p>
        {(d.wa || d.ig) && <p style={{ fontSize: 34 * s, fontWeight: 800, margin: `${6 * s}px 0 0` }}>{d.wa ? `WA ${tampilWA(d.wa)}` : `@${d.ig.replace(/^@/, "")}`}</p>}
      </div>
    </div>
  );
}

/** Render satu desain. Format cetak papan/spanduk/stiker punya tata letak sendiri; sisanya memakai template pilihan. */
export function Template({ tpl, fmt, ...p }: Omit<P, "w" | "h"> & { tpl: string; fmt: FormatK }) {
  const f = FORMAT.find((x) => x.k === fmt)!;
  const q = { ...p, w: f.w, h: f.h };
  if (fmt === "papan") return <Papan {...q} />;
  if (fmt === "spanduk") return <Spanduk {...q} />;
  if (fmt === "stiker") return <Stiker {...q} />;
  const T = SOSIAL[tpl] ?? Sorot;
  return <T {...q} />;
}
