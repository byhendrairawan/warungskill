"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus, Search } from "lucide-react";
import { renderSVG } from "uqr";
import { cekQris, nomorPesanan, qrisDenganNominal } from "@/lib/qris";
import { AngkaMuat } from "@/components/AngkaMuat";
import { useFotoGagal } from "@/lib/foto-gagal";
import { hurufDepan } from "@/lib/nama";
import { aksenTerbaca, teksDiAtas } from "@/lib/warna";

type M = { id: string; nama: string; harga: number; deskripsi: string | null; emoji: string | null; foto_url: string | null };
type Bayar = "qris" | "transfer" | "cod";
const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");

const NAMA_BAYAR: Record<Bayar, string> = { qris: "QRIS", transfer: "Transfer bank", cod: "Bayar di tempat (COD)" };

function FotoToko({ m, warna }: { m: M; warna: string }) {
  const foto = useFotoGagal(m.foto_url);
  if (m.foto_url && !foto.gagal) return <img {...foto.props} src={m.foto_url} alt={m.nama} loading="lazy" decoding="async" className="size-[min(6rem,26vw)] shrink-0 rounded-2xl bg-black/5 object-cover" />;
  return (
    <div aria-hidden className="grid size-[min(6rem,26vw)] shrink-0 place-items-center rounded-2xl text-5xl" style={{ background: warna + "1A" }}>
      {m.emoji && m.emoji !== "🍽️" ? m.emoji : <span className="text-4xl font-extrabold" style={{ color: aksenTerbaca(warna) }}>{hurufDepan(m.nama)}</span>}
    </div>
  );
}

export default function Keranjang({ menu, wa, nama, warna, slug, qris }: { menu: M[]; wa: string; nama: string; warna: string; slug: string; qris: string | null }) {
  const lsKey = `ws_keranjang_${slug}`;
  const qrisOk = !!qris && cekQris(qris).valid;
  const [q, setQ] = useState<Record<string, number>>({});
  const [pembeli, setPembeli] = useState({ nama: "", alamat: "", catatan: "" });
  const [ambil, setAmbil] = useState(false);
  const [bayar, setBayar] = useState<Bayar>(qrisOk ? "qris" : "transfer");
  const [nomor, setNomor] = useState("");
  const [tampilQr, setTampilQr] = useState(false);
  const [cari, setCari] = useState("");

  // Keranjang & data pembeli diingat di HP pembeli, jadi tidak hilang kalau halaman tertutup
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(lsKey) ?? "{}");
      const ada = new Set(menu.map((m) => m.id));
      if (v.q) setQ(Object.fromEntries(Object.entries(v.q as Record<string, number>).filter(([id, n]) => ada.has(id) && n > 0)));
      if (v.pembeli) setPembeli((p) => ({ ...p, nama: v.pembeli.nama ?? "", alamat: v.pembeli.alamat ?? "" }));
    } catch {}
  }, [lsKey, menu]);
  useEffect(() => {
    try {
      localStorage.setItem(lsKey, JSON.stringify({ q, pembeli: { nama: pembeli.nama, alamat: pembeli.alamat } }));
    } catch {}
  }, [lsKey, q, pembeli.nama, pembeli.alamat]);

  const item = menu.filter((m) => (q[m.id] ?? 0) > 0);
  const total = item.reduce((s, m) => s + m.harga * q[m.id], 0);
  const jumlah = item.reduce((s, m) => s + q[m.id], 0);
  const ubah = (id: string, d: number) => {
    setQ({ ...q, [id]: Math.min(99, Math.max(0, (q[id] ?? 0) + d)) });
    // Isi keranjang berubah = pesanan baru: jangan pakai ulang nomor & QR pesanan sebelumnya
    setNomor("");
    setTampilQr(false);
  };

  // <dialog> bawaan: Esc menutup, fokus tidak lari ke halaman di belakangnya
  const lembar = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (tampilQr) lembar.current?.showModal(); }, [tampilQr]);

  const svgQr = useMemo(() => {
    if (!qrisOk || !tampilQr || total <= 0) return "";
    try {
      return renderSVG(qrisDenganNominal(qris!, total), { border: 2 });
    } catch {
      return "";
    }
  }, [qrisOk, qris, tampilQr, total]);

  const teksPesan = (no: string) =>
    [
      `Halo ${nama}, saya mau pesan (No. ${no}):`,
      ...item.map((m) => `• ${m.nama} x${q[m.id]} = ${rp(m.harga * q[m.id])}`),
      `*Total: ${rp(total)}*`,
      "",
      `Nama: ${pembeli.nama}`,
      ambil ? "Ambil sendiri" : pembeli.alamat && `Antar ke: ${pembeli.alamat}`,
      pembeli.catatan && `Catatan: ${pembeli.catatan}`,
      `Bayar: ${NAMA_BAYAR[bayar]}${bayar === "qris" ? " (bukti bayar saya kirim di sini)" : ""}`,
    ].filter(Boolean).join("\n");

  const kirimWa = (no: string) => window.open(`https://wa.me/${wa}?text=${encodeURIComponent(teksPesan(no))}`, "_blank");

  const pesan = () => {
    const no = nomor || nomorPesanan();
    setNomor(no);
    if (bayar === "qris" && qrisOk) setTampilQr(true);
    else kirimWa(no);
  };

  // Simpan sebagai PNG supaya bisa dipilih "dari galeri" di aplikasi pembayaran
  const unduhQr = () => {
    if (!svgQr) return;
    const img = new Image();
    const src = URL.createObjectURL(new Blob([svgQr], { type: "image/svg+xml" }));
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 900;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, 900, 900);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, 900, 900);
      URL.revokeObjectURL(src);
      c.toBlob((b) => {
        if (!b) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(b);
        a.download = `qris-${slug}-${nomor}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }, "image/png");
    };
    img.src = src;
  };

  const selesai = () => {
    setTampilQr(false);
    setQ({});
    setNomor("");
    setPembeli((p) => ({ ...p, catatan: "" }));
  };

  if (menu.length === 0) return <p className="py-10 text-center text-teks-3">Menu belum tersedia.</p>;

  const isi = { background: warna, color: teksDiAtas(warna) };
  const siapPesan = !!pembeli.nama.trim() && (ambil || !!pembeli.alamat.trim());

  const kata = cari.trim().toLowerCase();
  const tampil = kata ? menu.filter((m) => `${m.nama} ${m.deskripsi ?? ""}`.toLowerCase().includes(kata)) : menu;

  return (
    <>
      {menu.length > 8 && (
        <label className="relative mb-3 block">
          <Search size={18} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-teks-3" />
          <input type="search" aria-label="Cari menu" className="input rounded-full pl-10" placeholder={`Cari dari ${menu.length} menu`} value={cari} onChange={(e) => setCari(e.target.value)} />
        </label>
      )}
      {tampil.length === 0 && <p className="py-6 text-center text-sm text-teks-2">Tidak ada menu &quot;{cari}&quot;. <button type="button" className="min-h-11 font-bold underline" onClick={() => setCari("")}>Lihat semua menu</button></p>}
      <ul className="space-y-3">
        {tampil.map((m) => (
          <li key={m.id} className="kartu flex gap-3 p-3">
            <FotoToko m={m} warna={warna} />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="font-bold leading-tight">{m.nama}</p>
              {m.deskripsi && <p className="mt-0.5 line-clamp-2 text-caption text-teks-2">{m.deskripsi}</p>}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-2">
                <p className="font-extrabold">{rp(m.harga)}</p>
                {(q[m.id] ?? 0) === 0 ? (
                  <button className="ml-auto min-h-11 rounded-full px-4 py-1.5 text-sm font-bold" style={isi} aria-label={`Tambah ${m.nama}`} onClick={() => ubah(m.id, 1)}>Tambah</button>
                ) : (
                  <div className="ml-auto flex items-center gap-1">
                    <button className="grid size-11 place-items-center rounded-full bg-black/5" onClick={() => ubah(m.id, -1)} aria-label={`Kurangi ${m.nama}`}><Minus size={18} aria-hidden /></button>
                    <span className="w-6 text-center font-bold" aria-live="polite">{q[m.id]}</span>
                    <button className="grid size-11 place-items-center rounded-full" style={isi} onClick={() => ubah(m.id, 1)} aria-label={`Tambah ${m.nama}`}><Plus size={18} aria-hidden /></button>
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {item.length > 0 && (
        <section className="kartu mt-5 space-y-3 p-4" aria-label="Data pemesan">
          <p className="font-bold">Ringkasan pesanan</p>
          <ul className="space-y-1 text-sm">
            {item.map((m) => (
              <li key={m.id} className="flex justify-between gap-2"><span className="min-w-0">{m.nama} ×{q[m.id]}</span><span className="shrink-0 tabular-nums">{rp(m.harga * q[m.id])}</span></li>
            ))}
            <li className="flex justify-between border-t border-dashed border-black/15 pt-1 font-extrabold"><span>Total</span><span>{rp(total)}</span></li>
          </ul>

          <label className="block"><span className="label">Nama kamu</span><input className="input" autoComplete="name" value={pembeli.nama} onChange={(e) => setPembeli({ ...pembeli, nama: e.target.value.slice(0, 60) })} /></label>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Cara terima">
            {[[false, "Diantar"], [true, "Ambil sendiri"]].map(([v, t]) => (
              <button key={String(v)} role="radio" aria-checked={ambil === v} onClick={() => setAmbil(v as boolean)} className={`min-h-11 rounded-2xl border text-sm font-bold ${ambil === v ? "" : "border-black/10 bg-white"}`} style={ambil === v ? { ...isi, borderColor: warna } : undefined}>{t as string}</button>
            ))}
          </div>
          {!ambil && <label className="block"><span className="label">Alamat antar</span><textarea className="input" rows={2} autoComplete="street-address" placeholder="Jalan, nomor rumah, patokan" value={pembeli.alamat} onChange={(e) => setPembeli({ ...pembeli, alamat: e.target.value.slice(0, 200) })} /></label>}
          <label className="block"><span className="label">Catatan (boleh kosong)</span><input className="input" placeholder="Level pedas, jam ambil, dan lain-lain" value={pembeli.catatan} onChange={(e) => setPembeli({ ...pembeli, catatan: e.target.value.slice(0, 200) })} /></label>

          <div>
            <p className="mb-1 text-sm font-semibold">Cara bayar</p>
            <div className="grid gap-2" role="radiogroup" aria-label="Cara bayar">
              {(["qris", "transfer", "cod"] as Bayar[]).filter((b) => b !== "qris" || qrisOk).map((b) => (
                <label key={b} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border px-3 text-sm font-semibold ${bayar === b ? "" : "border-black/10 bg-white"}`} style={bayar === b ? { borderColor: warna, background: warna + "14" } : undefined}>
                  <input type="radio" name="bayar" className="size-5 shrink-0" style={{ accentColor: warna }} checked={bayar === b} onChange={() => setBayar(b)} />
                  {NAMA_BAYAR[b]}
                  {b === "qris" && <span className="ml-auto text-right text-caption font-normal text-teks-2">semua e-wallet & m-banking</span>}
                </label>
              ))}
            </div>
            {bayar === "transfer" && <p className="mt-1 text-caption text-teks-3">Nomor rekening akan dikirim penjual lewat WhatsApp.</p>}
          </div>
        </section>
      )}

      {item.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-caption text-teks-2">{jumlah} item</p>
              <p className="font-extrabold"><AngkaMuat teks={rp(total)} /></p>
            </div>
            <button disabled={!siapPesan} onClick={pesan} className="min-h-12 shrink-0 rounded-2xl px-4 py-3 font-bold disabled:opacity-50 sm:px-5" style={bayar === "qris" && qrisOk ? isi : { background: "#15803D", color: "#fff" }}>
              {bayar === "qris" && qrisOk ? "Bayar QRIS & pesan" : "Pesan via WhatsApp"}
            </button>
          </div>
          {!siapPesan && <p className="mx-auto mt-1 max-w-xl text-caption text-teks-3">{!pembeli.nama.trim() ? "Isi nama dulu ya." : "Isi alamat antar, atau pilih ambil sendiri."}</p>}
        </div>
      )}

      {tampilQr && (
        <dialog ref={lembar} aria-label="Bayar dengan QRIS" onClose={() => setTampilQr(false)} onClick={(e) => { if (e.target === e.currentTarget) setTampilQr(false); }} className="fixed inset-x-0 top-auto bottom-0 m-0 mx-auto max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-transparent p-0 text-tinta backdrop:bg-black/50 sm:inset-y-0 sm:my-auto sm:h-fit sm:rounded-3xl">
          <div className="bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <p className="text-center text-sm text-teks-2">Pesanan {nomor} · {nama}</p>
            <p className="text-center font-extrabold"><AngkaMuat teks={rp(total)} maks={1.875} /></p>
            {svgQr ? (
              <div className="mx-auto mt-3 w-64 max-w-full rounded-2xl border border-black/10 p-2" dangerouslySetInnerHTML={{ __html: svgQr }} />
            ) : (
              <p className="mt-3 text-center text-sm text-cabai-600">QRIS gagal dibuat. Pilih cara bayar lain.</p>
            )}
            <ol className="mt-3 list-decimal space-y-0.5 pl-5 text-sm text-teks-2">
              <li>Scan pakai aplikasi bank/e-wallet apa saja. Nominal sudah terisi.</li>
              <li>Bayar, lalu simpan tangkapan layar bukti bayar.</li>
              <li>Kirim pesanan ke WhatsApp dan lampirkan buktinya.</li>
            </ol>
            <p className="mt-2 text-caption text-teks-3">Kalau scan dari HP yang sama: unduh QR, lalu pilih “dari galeri” di aplikasi pembayaranmu.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button className="min-h-12 rounded-2xl border border-black/10 font-bold" onClick={unduhQr} disabled={!svgQr}>Unduh QR</button>
              <button className="min-h-12 rounded-2xl bg-[#15803D] font-bold text-white" onClick={() => { kirimWa(nomor); selesai(); }}>Kirim ke WA</button>
            </div>
            <button className="mt-2 min-h-11 w-full text-sm font-semibold text-teks-2" onClick={() => setTampilQr(false)}>Kembali</button>
          </div>
        </dialog>
      )}
    </>
  );
}
