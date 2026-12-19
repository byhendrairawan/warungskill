"use client";
import { Kotak } from "@/components/dasar";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { ambil } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import { tanyaAI } from "@/lib/ai";
import { rupiah, angka } from "@/lib/hitung";
import { tglLokal, type Menu } from "@/lib/menu";
import { buatKalender, csvKalender, hitungPaket, momenDalam, MOMEN, PILAR, type IsiPaket, type Momen } from "@/lib/kalender";
import { CalendarDays, Copy, Check, Download, Sparkles, Gift } from "lucide-react";

type HasilMusiman = { paket: { nama: string; isi: IsiPaket[]; harga: number; alasan: string }[]; ide: { judul: string; caption: string }[]; tips: string[] };
const LS_SELESAI = "ws_kalender_selesai";

function Salin({ teks }: { teks: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button aria-label="Salin caption" className="grid size-10 shrink-0 place-items-center rounded-full text-teks-3 hover:bg-black/5" onClick={() => { navigator.clipboard.writeText(teks).then(() => { setOk(true); setTimeout(() => setOk(false), 1500); }).catch(() => {}); }}>
      {ok ? <Check size={16} className="text-sukses" /> : <Copy size={16} />}
    </button>
  );
}

const tglPendek = (t: string) => new Date(`${t}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
const sisaHari = (t: string) => Math.round((new Date(`${t}T00:00:00`).getTime() - new Date(`${tglLokal()}T00:00:00`).getTime()) / 86_400_000);

export default function Kalender() {
  const { user, profil } = useAuth();
  const [menuDb, setMenuDb] = useState<Menu[]>([]);
  const [menuTeks, setMenuTeks] = useState("");
  const [usaha, setUsaha] = useState("");
  const [awal, setAwal] = useState(tglLokal());
  const [selesai, setSelesai] = useState<Record<string, boolean>>({});
  const [momen, setMomen] = useState<Momen | null>(null);
  const [musiman, setMusiman] = useState<HasilMusiman | null>(null);
  const [proses, setProses] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    try { setSelesai(JSON.parse(localStorage.getItem(LS_SELESAI) ?? "{}")); } catch {}
  }, []);
  useEffect(() => {
    if (profil?.nama_usaha) setUsaha((u) => u || profil.nama_usaha || "");
  }, [profil]);
  useEffect(() => {
    if (!user) return;
    // Hanya untuk mengisi otomatis daftar menu; bila gagal, pengguna tetap bisa mengetik sendiri
    ambil((sb) => sb.from("menu").select("*").order("urutan").order("created_at"))
      .then((data) => {
        const m = (data as Menu[]) ?? [];
        setMenuDb(m);
        setMenuTeks((x) => x || m.slice(0, 6).map((i) => i.nama).join(", "));
      })
      .catch((e) => laporGalat(e, "kalender:muat-menu"));
  }, [user]);

  const menu = menuTeks.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 10);
  const kalender = useMemo(() => buatKalender({ awal, menu, usaha }), [awal, menuTeks, usaha]); // eslint-disable-line react-hooks/exhaustive-deps
  const terdekat = useMemo(() => {
    const a = momenDalam(tglLokal(), 60);
    return a.length ? a : MOMEN.filter((m) => m.tanggal >= tglLokal()).slice(0, 3);
  }, []);

  const centang = (t: string) => {
    const baru = { ...selesai, [t]: !selesai[t] };
    setSelesai(baru);
    try { localStorage.setItem(LS_SELESAI, JSON.stringify(baru)); } catch {}
  };

  const unduh = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csvKalender(kalender)], { type: "text/csv;charset=utf-8" }));
    a.download = `kalender-konten-${awal}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const buatPaket = async (m: Momen) => {
    setMomen(m);
    setMusiman(null);
    setErr("");
    if (!user) return setErr("Masuk dulu untuk memakai AI paket musiman.");
    if (menuDb.length === 0) return setErr("Tambahkan menu jualan (beserta harga & modal) di Jualan > Menu dulu, supaya paketnya dihitung dari menumu.");
    setProses(true);
    try {
      setMusiman(await tanyaAI<HasilMusiman>({ mode: "musiman", momen: m.nama, produk: m.produk, usaha, menu: menuDb.map((x) => ({ nama: x.nama, harga: Number(x.harga) })) }));
    } catch (e) {
      setErr((e as Error).message);
    }
    setProses(false);
  };

  const sudah = kalender.filter((k) => selesai[k.tanggal]).length;
  const minggu = [0, 7, 14, 21, 28].map((i) => kalender.slice(i, i + 7)).filter((x) => x.length);

  return (
    <main>
      <Header judul="Kalender Konten" kembali="/alat" />
      <p className="-mt-2 mb-4 text-sm text-teks-2">Rencana posting 30 hari yang seimbang: pamer produk, cerita dapur, testimoni, dan promo. Hari besar & tanggal gajian otomatis masuk.</p>

      <section className="kartu space-y-3 p-4">
        <div>
          <label className="label" htmlFor="kal-menu">Menu yang mau dipromosikan</label>
          <input id="kal-menu" className="input" value={menuTeks} placeholder="mis. Risol mayo, Cireng isi, Es teh jumbo" onChange={(e) => setMenuTeks(e.target.value.slice(0, 300))} />
          <p className="mt-1 text-caption text-teks-3">Pisahkan dengan koma. Menu bergiliran tiap hari.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="kal-usaha">Nama usaha</label>
            <input id="kal-usaha" className="input" value={usaha} onChange={(e) => setUsaha(e.target.value.slice(0, 60))} />
          </div>
          <div>
            <label className="label" htmlFor="kal-awal">Mulai</label>
            <input id="kal-awal" type="date" className="input" value={awal} onChange={(e) => e.target.value && setAwal(e.target.value)} />
          </div>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold"><Gift size={20} className="text-brand-700" />Momen terdekat</h2>
        <ul className="gulir-x -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
          {terdekat.map((m) => {
            const s = sisaHari(m.tanggal);
            return (
              <li key={m.k} className="kartu w-56 shrink-0 p-3">
                <p className="font-bold">{m.nama}</p>
                <p className="text-caption text-teks-2">{tglPendek(m.tanggal)}{m.perkiraan ? " (perkiraan)" : ""} · {s === 0 ? "hari ini" : `${s} hari lagi`}</p>
                <p className="mt-1 line-clamp-2 text-caption">{m.ide}</p>
                <button className="mt-2 flex min-h-10 items-center gap-1 text-sm font-bold text-brand-700" onClick={() => buatPaket(m)} disabled={proses}>
                  <Sparkles size={15} />{proses && momen?.k === m.k ? "Menyusun paket..." : "Buat paket dengan AI"}
                </button>
              </li>
            );
          })}
        </ul>
        {err && <div className="mt-2"><Kotak nada="bahaya">{err}</Kotak></div>}
        {musiman && momen && (
          <div className="mt-3 space-y-3" aria-live="polite">
            <h3 className="font-extrabold">Paket {momen.nama}</h3>
            {musiman.paket.map((p) => {
              const h = hitungPaket(p.isi, menuDb.map((m) => ({ nama: m.nama, harga: Number(m.harga), modal: Number(m.modal) })), p.harga);
              const tipis = h.untung <= 0 || h.margin < 15;
              return (
                <div key={p.nama} className="kartu p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold">{p.nama}</p>
                    <p className="text-lg font-extrabold">{rupiah(p.harga)}</p>
                  </div>
                  <p className="text-sm text-teks-2">{h.isi.map((i) => `${i.menu} ×${i.jumlah}`).join(" + ")}</p>
                  <p className="mt-1 text-caption text-teks-2">{p.alasan}</p>
                  <p className={`mt-2 text-sm ${tipis ? "font-semibold text-bahaya" : "text-teks-2"}`}>
                    Pembeli hemat {rupiah(h.hemat)} · modal {rupiah(h.modal)} · untungmu <b>{rupiah(h.untung)}</b> ({angka(h.margin)}%)
                    {tipis && ". Untung terlalu tipis, naikkan harga paket."}
                  </p>
                </div>
              );
            })}
            <div className="space-y-2">
              {musiman.ide.map((x) => (
                <div key={x.judul} className="kartu flex gap-2 p-3 text-sm">
                  <div className="flex-1"><p className="font-bold">{x.judul}</p><p className="whitespace-pre-wrap">{x.caption}</p></div>
                  <Salin teks={x.caption} />
                </div>
              ))}
            </div>
            {musiman.tips.length > 0 && (
              <ul className="list-disc space-y-1 rounded-2xl bg-kertas p-3 pl-8 text-sm">{musiman.tips.map((t) => <li key={t}>{t}</li>)}</ul>
            )}
            <p className="text-caption text-teks-3">Modal & untung dihitung dari menu jualanmu, bukan tebakan AI.</p>
          </div>
        )}
      </section>

      <section className="mt-7">
        <div className="flex items-end justify-between">
          <h2 className="flex items-center gap-2 text-lg font-extrabold"><CalendarDays size={20} className="text-brand-700" />Rencana 30 hari</h2>
          <span className="text-sm font-bold text-brand-700">{sudah}/30 terposting</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {Object.entries(PILAR).map(([k, p]) => <span key={k} className="flex items-center gap-1 text-caption text-teks-2"><span className="size-2.5 rounded-full" style={{ background: p.warna }} />{p.nama}</span>)}
        </div>
        {minggu.map((w, i) => (
          <div key={i} className="mt-4">
            <h3 className="mb-1.5 text-sm font-bold text-teks-2">Minggu {i + 1}</h3>
            <ul className="space-y-2">
              {w.map((h) => (
                <li key={h.tanggal} className={`kartu p-3 ${selesai[h.tanggal] ? "opacity-60" : ""}`} style={{ borderLeft: `4px solid ${PILAR[h.pilar].warna}` }}>
                  <div className="flex items-start gap-2">
                    <label className="-mt-2 -ml-2 grid size-11 shrink-0 cursor-pointer place-items-center"><input type="checkbox" aria-label={`Sudah diposting ${h.tanggal}`} className="size-5 accent-brand-600" checked={!!selesai[h.tanggal]} onChange={() => centang(h.tanggal)} /></label>
                    <div className="min-w-0 flex-1">
                      <p className="text-caption text-teks-3">{h.hari}, {tglPendek(h.tanggal)} · {h.format}</p>
                      <p className="font-bold leading-snug">{h.judul}</p>
                      <p className="mt-0.5 text-sm text-teks-2">{h.ide}</p>
                      <p className="mt-1.5 rounded-xl bg-kertas px-2.5 py-1.5 text-sm">{h.caption}</p>
                    </div>
                    <Salin teks={h.caption} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <button className="tombol-2 mt-5 w-full" onClick={unduh}><Download size={18} />Unduh untuk Google Sheets/Excel</button>
        <p className="mt-2 text-caption text-teks-3">Tanggal awal Ramadan adalah perkiraan; ikuti penetapan Kemenag. Hari libur 2027 sesuai SKB 3 Menteri.</p>
      </section>
    </main>
  );
}
