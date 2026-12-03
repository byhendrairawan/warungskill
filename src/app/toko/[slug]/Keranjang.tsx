"use client";
import { useState } from "react";

type M = { id: string; nama: string; harga: number; deskripsi: string | null; emoji: string | null; foto_url: string | null };
const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");

export default function Keranjang({ menu, wa, nama, warna }: { menu: M[]; wa: string; nama: string; warna: string }) {
  const [q, setQ] = useState<Record<string, number>>({});
  const [pembeli, setPembeli] = useState({ nama: "", alamat: "", catatan: "" });
  const item = menu.filter((m) => (q[m.id] ?? 0) > 0);
  const total = item.reduce((s, m) => s + m.harga * q[m.id], 0);
  const ubah = (id: string, d: number) => setQ({ ...q, [id]: Math.max(0, (q[id] ?? 0) + d) });

  const pesan = () => {
    const teks = [
      `Halo ${nama}, saya mau pesan:`,
      ...item.map((m) => `• ${m.nama} x${q[m.id]} = ${rp(m.harga * q[m.id])}`),
      `*Total: ${rp(total)}*`,
      "",
      `Nama: ${pembeli.nama}`,
      pembeli.alamat && `Alamat: ${pembeli.alamat}`,
      pembeli.catatan && `Catatan: ${pembeli.catatan}`,
    ].filter(Boolean).join("\n");
    window.open(`https://wa.me/${wa}?text=${encodeURIComponent(teks)}`, "_blank");
  };

  if (menu.length === 0) return <p className="py-10 text-center text-tinta/65">Menu belum tersedia.</p>;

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
                  <button className="rounded-full px-4 py-1.5 text-sm font-bold text-white" style={{ background: warna }} onClick={() => ubah(m.id, 1)}>Tambah</button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button className="size-8 rounded-full bg-black/5 font-bold" onClick={() => ubah(m.id, -1)} aria-label="Kurangi">−</button>
                    <span className="w-6 text-center font-bold">{q[m.id]}</span>
                    <button className="size-8 rounded-full font-bold text-white" style={{ background: warna }} onClick={() => ubah(m.id, 1)} aria-label="Tambah">+</button>
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {item.length > 0 && (
        <section className="kartu mt-5 space-y-2 p-4">
          <p className="font-bold">Data pemesan</p>
          <input className="input" placeholder="Nama kamu" value={pembeli.nama} onChange={(e) => setPembeli({ ...pembeli, nama: e.target.value })} />
          <textarea className="input" rows={2} placeholder="Alamat antar (kosongkan bila ambil sendiri)" value={pembeli.alamat} onChange={(e) => setPembeli({ ...pembeli, alamat: e.target.value })} />
          <input className="input" placeholder="Catatan (level pedas, jam ambil, dll.)" value={pembeli.catatan} onChange={(e) => setPembeli({ ...pembeli, catatan: e.target.value })} />
        </section>
      )}

      {item.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <div className="flex-1">
              <p className="text-xs text-tinta/70">{item.reduce((s, m) => s + q[m.id], 0)} item</p>
              <p className="text-lg font-extrabold">{rp(total)}</p>
            </div>
            <button disabled={!pembeli.nama} onClick={pesan} className="rounded-2xl bg-[#25D366] px-5 py-3 font-bold text-white disabled:opacity-50">
              Pesan via WhatsApp
            </button>
          </div>
          {!pembeli.nama && <p className="mx-auto mt-1 max-w-xl text-xs text-tinta/65">Isi nama dulu ya.</p>}
        </div>
      )}
    </>
  );
}
