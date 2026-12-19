"use client";
import { useEffect, useMemo, useState } from "react";
import { renderSVG } from "uqr";
import { cekQris, nomorPesanan, qrisDenganNominal } from "@/lib/qris";

type M = { id: string; nama: string; harga: number; deskripsi: string | null; emoji: string | null; foto_url: string | null };
type Bayar = "qris" | "transfer" | "cod";
const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");

const NAMA_BAYAR: Record<Bayar, string> = { qris: "QRIS", transfer: "Transfer bank", cod: "Bayar di tempat (COD)" };

export default function Keranjang({ menu, wa, nama, warna, slug, qris }: { menu: M[]; wa: string; nama: string; warna: string; slug: string; qris: string | null }) {
  const lsKey = `ws_keranjang_${slug}`;
  const qrisOk = !!qris && cekQris(qris).valid;
  const [q, setQ] = useState<Record<string, number>>({});
  const [pembeli, setPembeli] = useState({ nama: "", alamat: "", catatan: "" });
  const [ambil, setAmbil] = useState(false);
  const [bayar, setBayar] = useState<Bayar>(qrisOk ? "qris" : "transfer");
  const [nomor, setNomor] = useState("");
  const [tampilQr, setTampilQr] = useState(false);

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

  if (menu.length === 0) return <p className="py-10 text-center text-tinta/65">Menu belum tersedia.</p>;

  const siapPesan = !!pembeli.nama.trim() && (ambil || !!pembeli.alamat.trim());

  return (
    <>
      <ul className="space-y-3">
        {menu.map((m) => (
          <li key={m.id} className="kartu flex gap-3 p-3">
            {m.foto_url ? <img src={m.foto_url} alt={m.nama} loading="lazy" decoding="async" className="size-24 shrink-0 rounded-2xl bg-black/5 object-cover" /> : <div aria-hidden className="grid size-24 shrink-0 place-items-center rounded-2xl text-5xl" style={{ background: warna + "1A" }}>{m.emoji && m.emoji !== "🍽️" ? m.emoji : <span className="text-4xl font-extrabold" style={{ color: warna }}>{(m.nama.trim()[0] || "?").toUpperCase()}</span>}</div>}
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="font-bold leading-tight">{m.nama}</p>
              {m.deskripsi && <p className="mt-0.5 line-clamp-2 text-xs text-tinta/70">{m.deskripsi}</p>}
              <div className="mt-auto flex items-center justify-between pt-2">
                <p className="font-extrabold">{rp(m.harga)}</p>
                {(q[m.id] ?? 0) === 0 ? (
                  <button className="min-h-10 rounded-full px-4 py-1.5 text-sm font-bold text-white" style={{ background: warna }} onClick={() => ubah(m.id, 1)}>Tambah</button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button className="size-9 rounded-full bg-black/5 font-bold" onClick={() => ubah(m.id, -1)} aria-label={`Kurangi ${m.nama}`}>−</button>
                    <span className="w-6 text-center font-bold" aria-live="polite">{q[m.id]}</span>
                    <button className="size-9 rounded-full font-bold text-white" style={{ background: warna }} onClick={() => ubah(m.id, 1)} aria-label={`Tambah ${m.nama}`}>+</button>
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
              <li key={m.id} className="flex justify-between gap-2"><span>{m.nama} ×{q[m.id]}</span><span className="tabular-nums">{rp(m.harga * q[m.id])}</span></li>
            ))}
            <li className="flex justify-between border-t border-dashed border-black/15 pt-1 font-extrabold"><span>Total</span><span>{rp(total)}</span></li>
          </ul>

          <input aria-label="Nama kamu" className="input" placeholder="Nama kamu" value={pembeli.nama} onChange={(e) => setPembeli({ ...pembeli, nama: e.target.value.slice(0, 60) })} />
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Cara terima">
            {[[false, "Diantar"], [true, "Ambil sendiri"]].map(([v, t]) => (
              <button key={String(v)} role="radio" aria-checked={ambil === v} onClick={() => setAmbil(v as boolean)} className={`min-h-11 rounded-2xl border text-sm font-bold ${ambil === v ? "text-white" : "border-black/10 bg-white"}`} style={ambil === v ? { background: warna, borderColor: warna } : undefined}>{t as string}</button>
            ))}
          </div>
          {!ambil && <textarea aria-label="Alamat antar" className="input" rows={2} placeholder="Alamat antar" value={pembeli.alamat} onChange={(e) => setPembeli({ ...pembeli, alamat: e.target.value.slice(0, 200) })} />}
          <input aria-label="Catatan" className="input" placeholder="Catatan (level pedas, jam ambil, dll.)" value={pembeli.catatan} onChange={(e) => setPembeli({ ...pembeli, catatan: e.target.value.slice(0, 200) })} />

          <div>
            <p className="mb-1 text-sm font-semibold">Cara bayar</p>
            <div className="grid gap-2" role="radiogroup" aria-label="Cara bayar">
              {(["qris", "transfer", "cod"] as Bayar[]).filter((b) => b !== "qris" || qrisOk).map((b) => (
                <label key={b} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border px-3 text-sm font-semibold ${bayar === b ? "" : "border-black/10 bg-white"}`} style={bayar === b ? { borderColor: warna, background: warna + "14" } : undefined}>
                  <input type="radio" name="bayar" className="size-4" style={{ accentColor: warna }} checked={bayar === b} onChange={() => setBayar(b)} />
                  {NAMA_BAYAR[b]}
                  {b === "qris" && <span className="ml-auto text-xs font-normal text-tinta/65">semua e-wallet & m-banking</span>}
                </label>
              ))}
            </div>
            {bayar === "transfer" && <p className="mt-1 text-xs text-tinta/65">Nomor rekening akan dikirim penjual lewat WhatsApp.</p>}
          </div>
        </section>
      )}

      {item.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="flex-1">
              <p className="text-xs text-tinta/70">{jumlah} item</p>
              <p className="text-lg font-extrabold">{rp(total)}</p>
            </div>
            <button disabled={!siapPesan} onClick={pesan} className="min-h-12 rounded-2xl px-5 py-3 font-bold text-white disabled:opacity-50" style={{ background: bayar === "qris" && qrisOk ? warna : "#15803D" }}>
              {bayar === "qris" && qrisOk ? "Bayar QRIS & pesan" : "Pesan via WhatsApp"}
            </button>
          </div>
          {!siapPesan && <p className="mx-auto mt-1 max-w-xl text-xs text-tinta/65">{!pembeli.nama.trim() ? "Isi nama dulu ya." : "Isi alamat antar, atau pilih ambil sendiri."}</p>}
        </div>
      )}

      {tampilQr && (
        <div role="dialog" aria-modal="true" aria-label="Bayar dengan QRIS" className="fixed inset-0 z-50 grid place-items-end bg-black/50 sm:place-items-center" onClick={(e) => { if (e.target === e.currentTarget) setTampilQr(false); }}>
          <div className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-3xl">
            <p className="text-center text-sm text-tinta/70">Pesanan {nomor} · {nama}</p>
            <p className="text-center text-3xl font-extrabold">{rp(total)}</p>
            {svgQr ? (
              <div className="mx-auto mt-3 w-64 max-w-full rounded-2xl border border-black/10 p-2" dangerouslySetInnerHTML={{ __html: svgQr }} />
            ) : (
              <p className="mt-3 text-center text-sm text-cabai-600">QRIS gagal dibuat. Pilih cara bayar lain.</p>
            )}
            <ol className="mt-3 list-decimal space-y-0.5 pl-5 text-sm text-tinta/80">
              <li>Scan pakai aplikasi bank/e-wallet apa saja. Nominal sudah terisi.</li>
              <li>Bayar, lalu simpan tangkapan layar bukti bayar.</li>
              <li>Kirim pesanan ke WhatsApp dan lampirkan buktinya.</li>
            </ol>
            <p className="mt-2 text-xs text-tinta/65">Kalau scan dari HP yang sama: unduh QR, lalu pilih “dari galeri” di aplikasi pembayaranmu.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button className="min-h-12 rounded-2xl border border-black/10 font-bold" onClick={unduhQr} disabled={!svgQr}>Unduh QR</button>
              <button className="min-h-12 rounded-2xl bg-[#15803D] font-bold text-white" onClick={() => { kirimWa(nomor); selesai(); }}>Kirim ke WA</button>
            </div>
            <button className="mt-2 min-h-11 w-full text-sm font-semibold text-tinta/70" onClick={() => setTampilQr(false)}>Kembali</button>
          </div>
        </div>
      )}
    </>
  );
}
