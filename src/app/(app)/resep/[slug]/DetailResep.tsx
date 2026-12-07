"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { FotoResep } from "@/components/ui";
import { KATEGORI, type Resep } from "@/data/kategori";
import { bahanDenganHarga, biayaPakai, hitungResep, rupiah, angka } from "@/lib/hitung";
import { ambil, db } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import { pesanGalat } from "@/lib/galat";
import { bulatTakaran, faktorSkala } from "@/lib/resep-alat";
import { videoUntukResep } from "@/data/video-singkat";
import { Minus, Plus, PlayCircle, ChefHat, ClipboardList, Calculator, Heart, Clock, Gauge, Users, Lightbulb, Sparkles, Bike, Sticker, ShieldCheck, BookOpen, ChevronRight } from "lucide-react";

export default function DetailResep({ r, sumber }: { r: Resep; sumber?: { slug: string; judul: string } }) {
  const { harga, user } = useAuth();
  const [fav, setFav] = useState(false);
  const [tab, setTab] = useState<"bahan" | "langkah">("bahan");
  const [target, setTarget] = useState(r?.hasil ?? 1); // skala resep ke jumlah porsi tertentu

  useEffect(() => {
    if (!user || !r) return;
    ambil((sb) => sb.from("favorit").select("resep_slug").eq("resep_slug", r.slug).maybeSingle())
      .then((data) => setFav(!!data))
      .catch((e) => laporGalat(e, "resep:cek-favorit"));
  }, [user, r]);

  if (!r) return <main><Header judul="Resep tidak ditemukan" kembali="/resep" /></main>;
  const h = hitungResep(r, harga);
  const k = KATEGORI[r.kategori];
  const f = faktorSkala(r.hasil, target);
  const diskala = Math.abs(f - 1) > 1e-9;
  const video = videoUntukResep(r.nama);

  const toggleFav = async () => {
    if (!user) return (window.location.href = "/masuk");
    const sebelum = fav;
    setFav(!sebelum);
    const { error } = await db()
      .then((sb) => (sebelum ? sb.from("favorit").delete().eq("resep_slug", r.slug) : sb.from("favorit").insert({ resep_slug: r.slug })))
      .catch((e: unknown) => ({ error: e }));
    if (error) {
      setFav(sebelum); // kembalikan bila gagal tersimpan
      pesanGalat(error, "Gagal menyimpan favorit"); // laporkan bila bukan masalah sinyal
    }
  };

  return (
    <main>
      <Header
        judul={r.nama}
        kembali="/resep"
        diAtasFoto
        kanan={
          <button onClick={toggleFav} aria-label={fav ? "Hapus dari favorit" : "Simpan ke favorit"} aria-pressed={fav} className="grid size-11 shrink-0 place-items-center rounded-full bg-white/95 shadow-lembut transition active:scale-90">
            <Heart size={22} className={`transition ${fav ? "scale-110 fill-cabai-500 text-cabai-500" : ""}`} />
          </button>
        }
      />
      <FotoResep r={r} besar className="-mx-4 aspect-[5/4] w-[calc(100%+2rem)] max-w-none md:aspect-[16/9]" />
      <div className="relative -mx-4 -mt-7 rounded-t-[28px] bg-krem px-4 pt-5">
        <p className="text-sm font-semibold text-brand-700">{k.nama}{r.asal && <span className="font-medium text-tinta/65"> · Tren dari {r.asal}</span>}</p>
        <h2 className="mt-1 text-[26px] font-extrabold leading-tight">{r.nama}</h2>
        {r.nonHalal && (
          <p role="note" className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-800 ring-1 ring-red-200">
            Menu NON-HALAL (mengandung babi). Pasang label jelas di lapak & menu online, dan pisahkan alat masaknya dari menu halal.
          </p>
        )}
        <p className="mt-1.5 text-tinta/75">{r.deskripsi}</p>
        <dl className="mt-4 grid grid-cols-3 gap-2">
          {[
            { ik: Clock, l: "Waktu", v: `${r.durasiMenit} menit` },
            { ik: Gauge, l: "Tingkat", v: r.kesulitan },
            { ik: Users, l: "Hasil", v: `${r.hasil} ${r.satuan}` },
          ].map(({ ik: Ik, l, v }) => (
            <div key={l} className="flex flex-col items-center gap-0.5 rounded-2xl bg-white px-2 py-2.5 text-center shadow-lembut">
              <Ik size={18} className="text-brand-600" aria-hidden />
              <dt className="text-[11px] text-tinta/65">{l}</dt>
              <dd className="text-sm font-bold leading-tight">{v}</dd>
            </div>
          ))}
        </dl>
        {sumber && (
          <Link href={`/kelas/${sumber.slug}`} className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-brand-700">
            <BookOpen size={16} />Dari materi: {sumber.judul}
          </Link>
        )}
      </div>

      <section className="nota mt-5" aria-label={`Hitungan per ${r.satuan}`}>
        <p className="pt-1 text-center text-xs font-semibold tracking-wide text-tinta/65">HITUNGAN PER {r.satuan.toUpperCase()}</p>
        <div className="nota-garis mt-2" />
        <div className="nota-baris"><span className="text-tinta/75">Modal</span><span className="font-semibold">{rupiah(h.hppPerPorsi)}</span></div>
        <div className="nota-baris"><span className="text-tinta/75">Harga jual</span><span className="font-semibold">{rupiah(r.hargaJual)}</span></div>
        <div className="nota-garis" />
        <div className="nota-baris text-base"><span className="font-bold">Untung</span><span className="font-extrabold text-untung">{rupiah(h.untungPerPorsi)} <span className="text-xs font-semibold text-tinta/65">({angka(h.marginPersen)}%)</span></span></div>
        <p className="mt-1 border-t border-dashed border-tinta/25 pt-2 text-xs text-tinta/70">
          Harga pasaran {rupiah(r.hargaPasar[0])}–{rupiah(r.hargaPasar[1])}. Sekali masak {r.hasil} {r.satuan}, untung ±{rupiah(h.untungPerPorsi * r.hasil)}.
        </p>
        <Link href={`/alat/harga-jual?nama=${encodeURIComponent(r.nama)}&hpp=${Math.round(h.hppPerPorsi)}&jual=${r.hargaJual}`} className="mt-1 flex min-h-10 items-center gap-1.5 text-sm font-semibold text-brand-700">
          <Bike size={16} />Harga di GoFood/GrabFood, reseller & paket
        </Link>
      </section>

      <Link href={`/resep/${r.slug}/masak`} className="tombol mt-4 w-full"><ChefHat size={20} />Mulai mode masak</Link>
      <nav aria-label="Aksi resep" className="mt-2 grid grid-cols-3 gap-2">
        {[
          { href: `/resep/${r.slug}/rencana`, t: "Rencana jualan", ik: ClipboardList },
          { href: `/hpp/baru?dari=${r.slug}`, t: "Ubah HPP", ik: Calculator },
          { href: `/alat/label?resep=${r.slug}`, t: "Label kemasan", ik: Sticker },
        ].map(({ href, t, ik: Ik }) => (
          <Link key={t} href={href} className="kartu kartu-tekan flex min-h-[76px] flex-col items-center justify-center gap-1.5 px-1 text-center text-[12px] font-bold leading-tight">
            <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-700"><Ik size={18} aria-hidden /></span>
            {t}
          </Link>
        ))}
      </nav>

      <div role="tablist" aria-label="Isi resep" className="sticky top-[max(56px,calc(env(safe-area-inset-top)+52px))] z-20 -mx-4 mt-7 bg-krem/90 px-4 py-2 backdrop-blur-md">
        <div className="relative grid grid-cols-2 rounded-full bg-kertas p-1">
          <span aria-hidden className={`gerak-pegas absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-white shadow-lembut transition-transform duration-500 ${tab === "langkah" ? "translate-x-full" : ""}`} />
          {([["bahan", `Bahan (${r.bahan.length})`], ["langkah", `Cara membuat (${r.langkah.length})`]] as const).map(([k, t]) => (
            <button key={k} role="tab" id={`tab-${k}`} aria-controls={`isi-${k}`} aria-selected={tab === k} onClick={() => setTab(k)} className={`relative min-h-10 rounded-full text-sm font-bold transition-colors ${tab === k ? "text-tinta" : "text-tinta/65"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <section role="tabpanel" id="isi-bahan" aria-labelledby="tab-bahan" hidden={tab !== "bahan"} className="kartu mt-2 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="judul text-lg font-bold">Bahan untuk</h3>
          <div className="flex items-center gap-1" role="group" aria-label="Ubah jumlah porsi">
            <button type="button" aria-label="Kurangi porsi" onClick={() => setTarget((t) => Math.max(1, t - Math.max(1, Math.round(r.hasil / 4))))} className="grid size-10 place-items-center rounded-full bg-kertas active:scale-90"><Minus size={16} /></button>
            <label className="flex items-center gap-1 text-sm font-bold">
              <span className="sr-only">Jumlah {r.satuan}</span>
              <input type="number" inputMode="numeric" min={1} value={target || ""} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setTarget(Math.min(100000, Math.max(0, Math.round(Number(e.target.value)) || 0)))} onBlur={() => setTarget((t) => Math.max(1, t))} className="h-10 w-16 rounded-2xl border border-garis bg-white text-center text-base font-extrabold outline-none focus:border-brand-500" />
              {r.satuan}
            </label>
            <button type="button" aria-label="Tambah porsi" onClick={() => setTarget((t) => t + Math.max(1, Math.round(r.hasil / 4)))} className="grid size-10 place-items-center rounded-full bg-brand-600 text-white active:scale-90"><Plus size={16} /></button>
          </div>
        </div>
        <div className="mt-2 flex gap-1.5" aria-label="Kelipatan resep">
          {[0.5, 1, 2, 3].map((x) => {
            const n = Math.max(1, Math.round(r.hasil * x));
            return <button key={x} type="button" aria-pressed={target === n} onClick={() => setTarget(n)} className={`chip min-h-9 px-3 text-xs ${target === n ? "chip-aktif" : ""}`}>{x === 0.5 ? "½" : x}× resep</button>;
          })}
        </div>
        {diskala && <p className="mt-2 rounded-xl bg-kunyit-100 px-3 py-2 text-xs">Takaran sudah diubah untuk {target} {r.satuan} (resep asli {r.hasil} {r.satuan}). Bumbu & pengembang sebaiknya ditambah sedikit-sedikit sambil dicicipi.</p>}
        <ul className="mt-1 divide-y divide-garis">
          {r.bahan.map(([key, q]) => {
            const b = bahanDenganHarga(key, harga);
            if (!b) return null;
            return (
              <li key={key} className="flex justify-between py-2 text-sm">
                <span>{b.nama}</span>
                <span className="text-right">
                  <b>{angka(diskala ? bulatTakaran(q * f) : q, 1)} {b.satuan}</b>
                  <span className="block text-xs text-tinta/65">{rupiah(biayaPakai(key, q * f, harga))}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <h4 className="mt-3 text-sm font-bold text-tinta/70">Kemasan</h4>
        <ul className="divide-y divide-garis">
          {r.kemasan.map(([key, q]) => {
            const b = bahanDenganHarga(key, harga)!;
            return (
              <li key={key} className="flex justify-between py-2 text-sm">
                <span>{b.nama}</span>
                <span><b>{angka(Math.ceil(q * f - 1e-9))} {b.satuan}</b> <span className="text-xs text-tinta/65">{rupiah(biayaPakai(key, q * f, harga))}</span></span>
              </li>
            );
          })}
          <li className="flex justify-between py-2 text-sm"><span>Gas (perkiraan)</span><span className="text-xs text-tinta/65">{rupiah(r.gasPerMasak * Math.max(1, Math.ceil(f - 1e-9)))}</span></li>
        </ul>
        <div className="mt-2 flex justify-between border-t border-dashed border-tinta/25 pt-2 font-bold">
          <span>Total modal {diskala ? `${target} ${r.satuan}` : "sekali masak"}</span><span>{rupiah(diskala ? (h.biayaBahan + h.biayaKemasan) * f + r.gasPerMasak * Math.max(1, Math.ceil(f - 1e-9)) : h.totalBatch)}</span>
        </div>
        {r.bahanAsli && r.bahanAsli.length > 0 && (
          <details className="mt-3 rounded-xl bg-white/70 px-3 py-2 ring-1 ring-garis">
            <summary className="min-h-10 cursor-pointer py-2 text-sm font-semibold">Takaran asli dari materi</summary>
            <p className="text-xs text-tinta/65">Daftar di atas sudah diubah ke satuan belanja untuk hitung modal. Ini takaran seperti tertulis di materinya.</p>
            <ul className="mt-2 list-disc space-y-0.5 pb-2 pl-5 text-sm">
              {r.bahanAsli.map((b, i) => <li key={i}>{b}</li>)}
            </ul>
          </details>
        )}
        <button type="button" onClick={() => { setTab("langkah"); window.scrollTo({ top: (document.getElementById("tab-bahan")?.closest("[role=tablist]") as HTMLElement | null)?.offsetTop ?? 0, behavior: "smooth" }); }} className="mt-3 flex min-h-11 w-full items-center justify-center gap-1 rounded-full bg-kertas text-sm font-bold text-brand-700 active:bg-brand-100">
          Lanjut ke cara membuat<ChevronRight size={16} />
        </button>
      </section>

      <section role="tabpanel" id="isi-langkah" aria-labelledby="tab-langkah" hidden={tab !== "langkah"} className="kartu mt-2 px-4 py-4">
        <h3 className="judul text-lg font-bold">Cara membuat</h3>
        <ol className="mt-3 space-y-4">
          {r.langkah.map((l, i) => (
            <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
              <span className="judul grid size-7 shrink-0 place-items-center rounded-full bg-brand-100 text-sm leading-none text-brand-700">{i + 1}</span>
              <span>{l.t}{l.menit ? <span className="ml-1.5 inline-flex items-center gap-0.5 text-xs font-semibold text-tinta/65"><Clock size={12} />{l.menit} mnt</span> : null}</span>
            </li>
          ))}
        </ol>
      </section>

      {!r.nonHalal && (
        <Link href={`/alat/halal?resep=${r.slug}`} className="kartu kartu-tekan mt-7 flex items-center gap-3 px-4 py-3">
          <ShieldCheck size={22} className="shrink-0 text-brand-700" aria-hidden />
          <span className="flex-1 text-sm"><b className="block">Mau urus sertifikat halal?</b><span className="text-tinta/70">Cek bahan yang perlu logo halal & syarat self-declare</span></span>
        </Link>
      )}

      {video && (
        <section aria-labelledby="judul-video" className="mt-7">
          <div className="flex items-end justify-between">
            <h3 id="judul-video" className="judul text-lg font-bold">Video praktik terkait</h3>
            <Link href={`/kelas/video#${video.topik.k}`} className="-mr-2 inline-flex min-h-11 items-center rounded-full px-2 text-sm font-bold text-brand-700">Semua</Link>
          </div>
          <ul className="kartu mt-2 divide-y divide-garis overflow-hidden">
            {video.video.map((v) => (
              <li key={v.id}>
                <Link href={`/kelas/${v.kelas}/${v.id}`} className="kartu-tekan flex min-h-14 items-center gap-3 px-4 py-2.5">
                  <PlayCircle size={22} className="shrink-0 text-brand-700" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{v.judul.replace(/^\d+\.\s*/, "")}</span>
                  <ChevronRight size={16} className="shrink-0 text-tinta/45" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.tips.length > 0 && <section className="mt-7 border-l-[3px] border-kunyit-400 pl-4">
        <h3 className="judul flex items-center gap-2 text-lg font-bold"><Lightbulb size={18} />Tips jualan</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {r.tips.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </section>}

      <Link href={`/alat/tanya-resep?resep=${r.slug}`} className="tombol-2 mt-7 w-full">
        <Sparkles size={18} /> Tanya AI: ganti bahan, tekan modal, atau ubah porsi
      </Link>
    </main>
  );
}
