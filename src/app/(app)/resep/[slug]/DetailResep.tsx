"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { useToast } from "@/components/Umpan";
import { IkonRencana, IkonCekHalal, IkonLabelKemasan, IkonOjol, IkonVideo } from "@/components/ikon";
import { FotoResep, KartuResep, NumInput } from "@/components/ui";
import { BilahModal } from "@/components/dasar";
import { catatanResep, catatDilihat, MAKS_CATATAN, simpanCatatanResep } from "@/lib/jejak-resep";
import { KATEGORI, type Resep, type ResepKartu } from "@/data/kategori";
import { ALAT_MAP } from "@/data/bahan";
import { bahanDenganHarga, biayaPakai, hitungResep, rupiah, angka, untungAtauRugi } from "@/lib/hitung";
import { ambil, db } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import { pesanGalat } from "@/lib/galat";
import { bulatTakaran, faktorSkala } from "@/lib/resep-alat";
import { jamTunggu, judulBagian, skalaTakaran } from "@/lib/takaran";
import { videoUntukResep } from "@/data/video-singkat";
import { Minus, Plus, ChefHat, ClipboardList, Calculator, Heart, Clock, MessagesSquare, BookOpen, ChevronRight } from "lucide-react";

export default function DetailResep({ r, sumber, mirip = [] }: { r: Resep; mirip?: ResepKartu[]; sumber?: { slug: string; judul: string } }) {
  const { harga, user } = useAuth();
  const toast = useToast();
  const [fav, setFav] = useState(false);
  const [tab, setTab] = useState<"bahan" | "langkah">("bahan");
  const [target, setTarget] = useState(r?.hasil ?? 1); // skala resep ke jumlah porsi tertentu

  useEffect(() => {
    if (!user || !r) return;
    ambil((sb) => sb.from("favorit").select("resep_slug").eq("resep_slug", r.slug).maybeSingle())
      .then((data) => setFav(!!data))
      .catch((e) => laporGalat(e, "resep:cek-favorit"));
  }, [user, r]);

  useEffect(() => {
    if (r) catatDilihat(r.slug);
  }, [r]);

  if (!r) return <main><Header judul="Resep tidak ditemukan" kembali="/resep" /></main>;
  const h = hitungResep(r, harga);
  const k = KATEGORI[r.kategori];
  const f = faktorSkala(r.hasil, target);
  const diskala = Math.abs(f - 1) > 1e-9;
  const tunggu = jamTunggu(r.langkah, r.durasiMenit);
  const video = videoUntukResep(r.nama);

  const toggleFav = async () => {
    if (!user) return (window.location.href = `/masuk?mode=masuk&lanjut=/resep/${r.slug}`);
    const sebelum = fav;
    setFav(!sebelum);
    const { error } = await db()
      .then((sb) => (sebelum ? sb.from("favorit").delete().eq("resep_slug", r.slug) : sb.from("favorit").insert({ resep_slug: r.slug })))
      .catch((e: unknown) => ({ error: e }));
    if (error && (error as { code?: string }).code !== "23505") { // 23505 = sudah tersimpan dari perangkat lain
      setFav(sebelum); // kembalikan bila gagal tersimpan
      toast(pesanGalat(error, "Gagal menyimpan favorit"), { jenis: "galat" });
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
            <Heart size={22} className={`transition ${fav ? "scale-110 fill-bahaya text-bahaya" : ""}`} />
          </button>
        }
      />
      <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-8 lg:pt-16">
      <div className="lg:sticky lg:top-20">
      <FotoResep r={r} besar className="-mx-4 aspect-[5/4] w-[calc(100%+2rem)] max-w-none md:aspect-[16/9] lg:mx-0 lg:aspect-[5/3] lg:w-full lg:rounded-3xl" />
      <div className="relative -mx-4 -mt-7 rounded-t-3xl bg-krem px-4 pt-5 lg:mx-0 lg:mt-0 lg:rounded-none lg:px-0 lg:pt-4">
        <p className="text-sm font-semibold text-brand-700">{k.nama}{r.asal && <span className="font-medium text-teks-3"> · Tren dari {r.asal}</span>}</p>
        <h2 className="mt-1 text-2xl font-extrabold leading-tight">{r.nama}</h2>
        {r.nonHalal && (
          <p role="note" className="mt-2 rounded-xl bg-bahaya-50 px-3 py-2 text-sm font-semibold text-bahaya ring-1 ring-bahaya/20">
            Menu NON-HALAL (mengandung babi). Pasang label jelas di lapak & menu online, dan pisahkan alat masaknya dari menu halal.
          </p>
        )}
        <p className="mt-1.5 text-teks-2">{r.deskripsi}</p>
        <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {[
            { l: "Waktu", v: `${r.durasiMenit} menit${tunggu ? ` + ${tunggu} jam menunggu` : ""}` },
            { l: "Tingkat", v: r.kesulitan },
            { l: "Hasil", v: `${r.hasil} ${r.satuan}` },
          ].map(({ l, v }) => (
            <div key={l} className="flex gap-1.5">
              <dt className="text-teks-3">{l}</dt>
              <dd className="font-bold">{v}</dd>
            </div>
          ))}
        </dl>
        {sumber && (
          <Link href={`/kelas/${sumber.slug}`} className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-700">
            <BookOpen size={16} />Dari materi: {sumber.judul}
          </Link>
        )}
      </div>

      <section className="nota mt-5" aria-label={`Hitungan per ${r.satuan}`}>
        <p className="pt-1 text-center text-sm font-semibold text-teks-2">Hitungan per {r.satuan}</p>
        <div className="nota-garis mt-2" />
        <div className="nota-baris"><span className="text-teks-2">Modal</span><span className="font-semibold">{rupiah(h.hppPerPorsi)}</span></div>
        <div className="nota-baris"><span className="text-teks-2">Harga jual</span><span className="font-semibold">{rupiah(r.hargaJual)}</span></div>
        <div className="nota-garis" />
        <div className="nota-baris text-base"><span className="font-bold">Untung</span><span className="font-extrabold text-untung">{rupiah(h.untungPerPorsi)} <span className="text-caption font-semibold text-teks-3">({angka(h.marginPersen)}%)</span></span></div>
        <div className="my-1"><BilahModal modal={h.hppPerPorsi} jual={r.hargaJual} tebal /></div>
        <p className="mt-1 border-t border-dashed border-tinta/25 pt-2 text-caption text-teks-2">
          Harga pasaran {rupiah(r.hargaPasar[0])}–{rupiah(r.hargaPasar[1])}. Sekali masak {r.hasil} {r.satuan}, {untungAtauRugi(h.untungPerPorsi * r.hasil)}.
        </p>
        <Link href={`/alat/harga-jual?nama=${encodeURIComponent(r.nama)}&hpp=${Math.round(h.hppPerPorsi)}&jual=${r.hargaJual}`} className="mt-1 flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-700">
          <IkonOjol size={16} aria-hidden />Harga di GoFood/GrabFood, reseller & paket
        </Link>
      </section>

      <Link href={`/resep/${r.slug}/masak`} className="tombol mt-4 w-full"><ChefHat size={20} />Mulai mode masak</Link>
      <nav aria-label="Aksi resep" className="kartu mt-2 grid grid-cols-3 divide-x divide-garis overflow-hidden">
        {[
          { href: `/resep/${r.slug}/rencana`, t: "Rencana jualan", ik: ClipboardList },
          { href: `/hpp/baru?dari=${r.slug}`, t: "Ubah HPP", ik: Calculator },
          { href: `/alat/label?resep=${r.slug}`, t: "Label kemasan", ik: IkonLabelKemasan },
        ].map(({ href, t, ik: Ik }) => (
          <Link key={t} href={href} className="kartu-tekan flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-center text-caption font-bold leading-tight">
            <Ik size={20} className="text-brand-700" aria-hidden />
            {t}
          </Link>
        ))}
      </nav>
      <Link href={`/rencana?resep=${r.slug}`} className="mt-1 flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand-700"><IkonRencana size={18} aria-hidden />Buat Rencana Usaha dari menu ini</Link>

      </div>
      <div className="min-w-0">
      <div role="tablist" aria-label="Isi resep" className="lg:hidden sticky top-[max(56px,calc(env(safe-area-inset-top)+52px))] z-20 -mx-4 mt-7 bg-krem/90 px-4 py-2 backdrop-blur-md">
        <div className="relative grid grid-cols-2 rounded-full bg-kertas p-1">
          <span aria-hidden className={`gerak-halus absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-white shadow-lembut transition-transform duration-500 ${tab === "langkah" ? "translate-x-full" : ""}`} />
          {([["bahan", `Bahan (${r.bahan.length})`], ["langkah", `Cara membuat (${r.langkah.length})`]] as const).map(([k, t]) => (
            <button key={k} role="tab" id={`tab-${k}`} aria-controls={`isi-${k}`} aria-selected={tab === k} onClick={() => setTab(k)} className={`relative min-h-11 rounded-full text-sm font-bold transition-colors ${tab === k ? "text-tinta" : "text-teks-3"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <section role="tabpanel" id="isi-bahan" aria-labelledby="tab-bahan" className={`kartu mt-2 px-4 py-3 lg:mt-0 lg:block ${tab === "bahan" ? "" : "hidden"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="judul text-lg font-bold">Bahan untuk</h3>
          <div className="flex items-center gap-1" role="group" aria-label="Ubah jumlah porsi">
            <button type="button" aria-label="Kurangi porsi" onClick={() => setTarget((t) => Math.max(1, t - Math.max(1, Math.round(r.hasil / 4))))} className="grid size-11 place-items-center rounded-full bg-kertas active:scale-90"><Minus size={16} /></button>
            <label className="flex items-center gap-1 text-sm font-bold">
              <span className="sr-only">Jumlah {r.satuan}</span>
              <NumInput desimal={false} value={target} onFocus={(e) => e.currentTarget.select()} onChange={(n) => setTarget(Math.min(100000, Math.round(n)))} onBlur={() => setTarget((t) => Math.max(1, t))} className="h-11 w-16 rounded-2xl border border-garis bg-white text-center text-base font-extrabold outline-none focus:border-brand-500" />
              {r.satuan}
            </label>
            <button type="button" aria-label="Tambah porsi" onClick={() => setTarget((t) => t + Math.max(1, Math.round(r.hasil / 4)))} className="grid size-11 place-items-center rounded-full bg-brand-600 text-white active:scale-90"><Plus size={16} /></button>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1.5" aria-label="Kelipatan resep">
          {[0.5, 1, 2, 3].map((x) => {
            const n = Math.max(1, Math.round(r.hasil * x));
            return <button key={x} type="button" aria-pressed={target === n} onClick={() => setTarget(n)} className={`chip h-auto justify-center px-1 text-center leading-tight whitespace-normal max-[379px]:text-caption ${target === n ? "chip-aktif" : "text-teks-2"}`}>{x === 0.5 ? "½" : x}× resep</button>;
          })}
        </div>
        {diskala && <p className="mt-2 rounded-2xl bg-peringatan-50 px-3 py-2 text-caption text-peringatan">Takaran sudah diubah untuk {target} {r.satuan} (resep asli {r.hasil} {r.satuan}). Bumbu & pengembang sebaiknya ditambah sedikit-sedikit sambil dicicipi.</p>}
        <h4 className="mt-3 text-sm font-bold">Alat</h4>
        <p className="mt-1 text-sm">{r.alat.flatMap((k) => ALAT_MAP[k]?.nama ?? []).join(", ")}</p>
        {r.bahanAsli && r.bahanAsli.length > 0 && (
          <>
            <h4 className="mt-3 text-sm font-bold">Takaran untuk memasak</h4>
            <ul className="mt-1 space-y-1 text-sm">
              {r.bahanAsli.map((b, i) =>
                judulBagian(b) ? <li key={i} className="pt-2 font-bold text-teks-2">{b.replace(/:$/, "")}</li> : <li key={i} className="ml-4 list-disc">{skalaTakaran(b, f)}</li>,
              )}
            </ul>
            <h4 className="mt-5 text-sm font-bold">Belanja dan modal</h4>
            <p className="text-caption text-teks-3">Bahan yang sama dari tiap bagian sudah dijumlahkan.</p>
          </>
        )}
        <ul className="mt-1 divide-y divide-garis">
          {r.bahan.map(([key, q]) => {
            const b = bahanDenganHarga(key, harga);
            if (!b) return null;
            return (
              <li key={key} className="flex justify-between py-2 text-sm">
                <span>{b.nama}</span>
                <span className="text-right">
                  <b>{angka(diskala ? bulatTakaran(q * f) : q, 1)} {b.satuan}</b>
                  <span className="block text-caption text-teks-3">{rupiah(biayaPakai(key, q * f, harga))}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <h4 className="mt-3 text-sm font-bold text-teks-2">Kemasan</h4>
        <ul className="divide-y divide-garis">
          {r.kemasan.map(([key, q]) => {
            const b = bahanDenganHarga(key, harga)!;
            return (
              <li key={key} className="flex justify-between py-2 text-sm">
                <span>{b.nama}</span>
                <span><b>{angka(Math.ceil(q * f - 1e-9))} {b.satuan}</b> <span className="text-caption text-teks-3">{rupiah(biayaPakai(key, q * f, harga))}</span></span>
              </li>
            );
          })}
          <li className="flex justify-between py-2 text-sm"><span>Gas (perkiraan)</span><span className="text-caption text-teks-3">{rupiah(r.gasPerMasak * Math.max(1, Math.ceil(f - 1e-9)))}</span></li>
        </ul>
        <div className="mt-2 flex justify-between border-t border-dashed border-tinta/25 pt-2 font-bold">
          <span>Total modal {diskala ? `${target} ${r.satuan}` : "sekali masak"}</span><span>{rupiah(diskala ? (h.biayaBahan + h.biayaKemasan) * f + r.gasPerMasak * Math.max(1, Math.ceil(f - 1e-9)) : h.totalBatch)}</span>
        </div>
        <button type="button" onClick={() => { setTab("langkah"); window.scrollTo({ top: (document.getElementById("tab-bahan")?.closest("[role=tablist]") as HTMLElement | null)?.offsetTop ?? 0, behavior: "smooth" }); }} className="mt-3 flex min-h-11 w-full items-center justify-center gap-1 rounded-full bg-kertas text-sm font-bold text-brand-700 active:bg-brand-100 lg:hidden">
          Lanjut ke cara membuat<ChevronRight size={16} />
        </button>
      </section>

      <section role="tabpanel" id="isi-langkah" aria-labelledby="tab-langkah" className={`kartu mt-2 px-4 py-4 lg:mt-4 lg:block ${tab === "langkah" ? "" : "hidden"}`}>
        <h3 className="judul text-lg font-bold">Cara membuat</h3>
        <ol className="mt-3 space-y-4">
          {r.langkah.map((l, i) => (
            <li key={i} className="flex gap-3 text-base leading-relaxed">
              <span className="judul grid size-7 shrink-0 place-items-center rounded-full bg-brand-100 text-sm leading-none text-brand-700">{i + 1}</span>
              <span>{l.t}{l.menit ? <span className="ml-1.5 inline-flex items-center gap-0.5 text-caption font-semibold text-teks-3"><Clock size={12} />{l.menit} mnt</span> : null}</span>
            </li>
          ))}
        </ol>
      </section>

      <CatatanSendiri key={r.slug} slug={r.slug} />

      {!r.nonHalal && (
        <Link href={`/alat/halal?resep=${r.slug}`} className="kartu kartu-tekan mt-7 flex items-center gap-3 px-4 py-3">
          <IkonCekHalal size={22} className="shrink-0 text-brand-700" aria-hidden />
          <span className="flex-1 text-sm"><b className="block">Mau urus sertifikat halal?</b><span className="text-teks-2">Cek bahan yang perlu logo halal & syarat self-declare</span></span>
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
                  <IkonVideo size={22} className="shrink-0 text-brand-700" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{v.judul.replace(/^\d+\.\s*/, "")}</span>
                  <ChevronRight size={16} className="shrink-0 text-teks-3" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.tips.length > 0 && <section className="mt-7">
        <h3 className="judul text-lg font-bold">Tips jualan</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {r.tips.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </section>}

      <Link href={`/alat/tanya-resep?resep=${r.slug}`} className="tombol-2 mt-7 w-full">
        <MessagesSquare size={18} /> Tanya AI soal resep ini
      </Link>
      </div>
      </div>

      {mirip.length > 0 && (
        <section aria-labelledby="judul-mirip" className="mt-8">
          <h3 id="judul-mirip" className="judul text-lg font-bold">Resep yang mirip</h3>
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-4">
            {mirip.map((x) => <KartuResep key={x.slug} r={x} harga={harga} />)}
          </div>
        </section>
      )}
    </main>
  );
}

/** Catatan pribadi (mis. "gula cukup 80 gram"), tersimpan otomatis di perangkat ini */
function CatatanSendiri({ slug }: { slug: string }) {
  const [teks, setTeks] = useState("");
  const [status, setStatus] = useState("");
  useEffect(() => {
    setTeks(catatanResep(slug));
  }, [slug]);
  return (
    <section className="mt-7">
      <label htmlFor="catatan-resep" className="judul block text-lg font-bold">Catatanku</label>
      <textarea
        id="catatan-resep"
        aria-describedby="ket-catatan"
        className="input mt-2 text-sm [field-sizing:content]"
        rows={2}
        maxLength={MAKS_CATATAN}
        placeholder="mis. gula cukup 80 gram, goreng api kecil"
        value={teks}
        onChange={(e) => {
          setTeks(e.target.value);
          setStatus(simpanCatatanResep(slug, e.target.value) ? "Tersimpan di perangkat ini" : "Tidak bisa disimpan. Penyimpanan browser penuh atau mode privat aktif.");
        }}
      />
      <p id="ket-catatan" role="status" className="mt-1 text-caption text-teks-3">{status || "Hanya kamu yang melihat, tersimpan di perangkat ini."}</p>
    </section>
  );
}
