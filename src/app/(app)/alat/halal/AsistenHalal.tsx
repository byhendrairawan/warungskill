"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { useToast } from "@/components/Umpan";
import { salinTeks } from "@/lib/salin";
import { ambil } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import type { DataHpp } from "@/lib/hpp";
import { cekResep, normal, pecahDaftar, teksDaftarBahan, LABEL_TINGKAT, LANGKAH_SIHALAL, SYARAT_SELF_DECLARE, type HasilBahan } from "@/lib/halal";
import { BadgeCheck, ShieldAlert, ShieldCheck, ClipboardCopy, Check, ExternalLink, Info, ChevronDown } from "lucide-react";

export type ResepHalal = { slug: string; nama: string; nonHalal: boolean; bahan: string[] };
type Sumber = "resep" | "hpp" | "tulis";
type HppRingkas = Pick<DataHpp, "nama" | "items"> & { id: string };

const LS_CATATAN = "ws_halal_catatan"; // merek & no. sertifikat per bahan
const LS_SYARAT = "ws_halal_syarat";

function baca<T>(k: string, def: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : def;
  } catch {
    return def;
  }
}
function tulis(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}

const SEMUA_SYARAT = SYARAT_SELF_DECLARE.flatMap((g) => g.isi);

export default function AsistenHalal({ resep }: { resep: ResepHalal[] }) {
  const q = useSearchParams();
  const { user } = useAuth();
  const [sumber, setSumber] = useState<Sumber>(q.get("hpp") ? "hpp" : q.get("resep") || !q.get("bahan") ? "resep" : "tulis");
  const [slug, setSlug] = useState(() => {
    const s = q.get("resep");
    return s && resep.some((r) => r.slug === s) ? s : resep[0]?.slug ?? "";
  });
  const [hppList, setHppList] = useState<HppRingkas[]>([]);
  const [hppId, setHppId] = useState(q.get("hpp") ?? "");
  const [namaSendiri, setNamaSendiri] = useState((q.get("nama") ?? "").slice(0, 80));
  const [teks, setTeks] = useState((q.get("bahan") ?? "").slice(0, 3000));
  const [catatan, setCatatan] = useState<Record<string, string>>({});
  const [syarat, setSyarat] = useState<Record<string, boolean>>({});
  const [disalin, setDisalin] = useState(false);
  const [buka, setBuka] = useState<string | null>(null);

  useEffect(() => {
    setCatatan(baca(LS_CATATAN, {}));
    setSyarat(baca(LS_SYARAT, {}));
  }, []);

  useEffect(() => {
    if (!user) return;
    ambil((sb) => sb.from("hpp").select("id,nama,items").order("updated_at", { ascending: false }))
      .then((data) => {
        const list = (data as HppRingkas[]) ?? [];
        setHppList(list);
        setHppId((id) => id || list[0]?.id || "");
      })
      .catch((e) => laporGalat(e, "halal:muat-hpp"));
  }, [user]);

  const pilihan = useMemo((): { nama: string; bahan: string[] } => {
    if (sumber === "resep") {
      const r = resep.find((x) => x.slug === slug);
      return { nama: r?.nama ?? "", bahan: r?.bahan ?? [] };
    }
    if (sumber === "hpp") {
      const h = hppList.find((x) => x.id === hppId);
      return { nama: h?.nama ?? "", bahan: (h?.items ?? []).filter((i) => i.jenis === "bahan" && i.nama.trim()).map((i) => i.nama) };
    }
    return { nama: namaSendiri, bahan: pecahDaftar(teks) };
  }, [sumber, slug, resep, hppList, hppId, namaSendiri, teks]);

  const hasil = useMemo(() => cekResep(pilihan.nama, pilihan.bahan), [pilihan]);
  const kunci = (b: HasilBahan) => normal(b.nama);
  const catatanPerNama = Object.fromEntries(hasil.bahan.map((b) => [b.nama, catatan[kunci(b)] ?? ""]));
  const perluBukti = hasil.bahan.filter((b) => b.tingkat === "kritis" || b.tingkat === "periksa");
  const sudahBukti = perluBukti.filter((b) => catatan[kunci(b)]?.trim()).length;

  const ubahCatatan = (b: HasilBahan, v: string) => {
    const baru = { ...catatan, [kunci(b)]: v.slice(0, 120) };
    setCatatan(baru);
    tulis(LS_CATATAN, baru);
  };
  const centang = (id: string) => {
    const baru = { ...syarat, [id]: !syarat[id] };
    setSyarat(baru);
    tulis(LS_SYARAT, baru);
  };
  const toast = useToast();
  const salin = async () => {
    if (!(await salinTeks(teksDaftarBahan(pilihan.nama, hasil.bahan, catatanPerNama)))) return toast("Daftar bahan tidak bisa disalin. Buka app lewat Chrome atau Safari lalu coba lagi.", { jenis: "galat" });
    setDisalin(true);
    setTimeout(() => setDisalin(false), 1800);
  };

  const selesai = SEMUA_SYARAT.filter((s) => syarat[s.id]).length;
  const STATUS = {
    siap: { ikon: ShieldCheck, kelas: "bg-sukses-50 ring-sukses/20 text-sukses", judul: "Bahan aman untuk self-declare", isi: "Tidak ada bahan yang menghalangi. Lanjut cek syarat usaha di bawah." },
    lengkapi: { ikon: BadgeCheck, kelas: "bg-peringatan-50 ring-peringatan/20 text-peringatan", judul: "Bisa self-declare, lengkapi bukti halal", isi: `${perluBukti.length} bahan perlu logo/nomor sertifikat halal. Catat mereknya di bawah (${sudahBukti}/${perluBukti.length} sudah).` },
    tidak: { ikon: ShieldAlert, kelas: "bg-bahaya-50 ring-bahaya/20 text-bahaya", judul: "Belum bisa self-declare", isi: "Ganti bahan atau nama produk yang ditandai merah dulu." },
  }[hasil.status];
  const IkonStatus = STATUS.ikon;

  return (
    <main>
      <Header judul="Asisten Halal" kembali="/alat" />
      <p className="-mt-2 mb-4 text-sm text-teks-2">
        Produk makanan & minuman usaha mikro-kecil wajib bersertifikat halal mulai Oktober 2026. Cek bahan resepmu, lengkapi buktinya, lalu daftar gratis lewat jalur self-declare.
      </p>

      <div className="gulir-x -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Sumber resep">
        {([["resep", "Resep WarungSkill"], ["hpp", "Resep HPP saya"], ["tulis", "Tulis sendiri"]] as const).map(([k, t]) => (
          <button key={k} role="tab" aria-selected={sumber === k} className={`chip ${sumber === k ? "chip-aktif" : ""}`} onClick={() => setSumber(k)}>{t}</button>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
      <div>
      <section className="kartu space-y-3 p-4">
        {sumber === "resep" && (
          <div>
            <label className="label" htmlFor="pilih-resep">Pilih resep</label>
            <select id="pilih-resep" className="input" value={slug} onChange={(e) => setSlug(e.target.value)}>
              {resep.map((r) => <option key={r.slug} value={r.slug}>{r.nama}{r.nonHalal ? " (non-halal)" : ""}</option>)}
            </select>
          </div>
        )}
        {sumber === "hpp" && (
          !user ? (
            <p className="text-sm text-teks-2">Masuk dulu untuk memakai resep yang kamu simpan di Kalkulator HPP, atau pilih “Tulis sendiri”.</p>
          ) : hppList.length === 0 ? (
            <p className="text-sm text-teks-2">Belum ada hitungan HPP tersimpan. Simpan resepmu di Kalkulator HPP, atau pilih “Tulis sendiri”.</p>
          ) : (
            <div>
              <label className="label" htmlFor="pilih-hpp">Pilih resep HPP</label>
              <select id="pilih-hpp" className="input" value={hppId} onChange={(e) => setHppId(e.target.value)}>
                {hppList.map((h) => <option key={h.id} value={h.id}>{h.nama || "Tanpa nama"}</option>)}
              </select>
            </div>
          )
        )}
        {sumber === "tulis" && (
          <>
            <div>
              <label className="label" htmlFor="nama-produk">Nama produk</label>
              <input id="nama-produk" className="input" value={namaSendiri} placeholder="mis. Puding Cokelat Lumer" onChange={(e) => setNamaSendiri(e.target.value.slice(0, 80))} />
            </div>
            <div>
              <label className="label" htmlFor="daftar-bahan">Daftar bahan</label>
              <textarea id="daftar-bahan" className="input min-h-32" value={teks} placeholder={"Satu bahan per baris, atau pisahkan dengan koma.\nmis. Susu cair 500 ml, gelatin 10 g, gula 80 g, vanili"} onChange={(e) => setTeks(e.target.value.slice(0, 3000))} />
              <p className="mt-1 text-caption text-teks-3">Takaran boleh ikut ditempel, nanti dibuang otomatis.</p>
            </div>
          </>
        )}
      </section>

      {hasil.bahan.length > 0 && (
        <>
          <section className={`mt-4 flex gap-3 rounded-2xl p-4 ring-1 ${STATUS.kelas}`} aria-live="polite">
            <IkonStatus size={28} className="shrink-0" aria-hidden />
            <div>
              <p className="font-extrabold">{STATUS.judul}</p>
              <p className="text-sm">{STATUS.isi}</p>
            </div>
          </section>

          {!hasil.nama.boleh && (
            <p role="note" className="mt-3 rounded-xl bg-bahaya-50 px-3 py-2 text-sm text-bahaya ring-1 ring-bahaya/20">
              <b>Nama “{pilihan.nama}”:</b> {hasil.nama.alasan} {hasil.nama.saran}
            </p>
          )}

          <div className="kartu mt-4 grid grid-cols-4 divide-x divide-garis py-3 text-center">
            {(["tidak-boleh", "kritis", "periksa", "aman"] as const).map((t) => (
              <div key={t} className="px-1">
                <p className="text-lg font-extrabold leading-none">{hasil.jumlah[t]}</p>
                <p className="mt-1 text-caption leading-tight text-teks-2">{LABEL_TINGKAT[t].teks}</p>
              </div>
            ))}
          </div>

          <ul className="kartu mt-4 divide-y divide-garis">
            {hasil.bahan.map((b) => {
              const lbl = LABEL_TINGKAT[b.tingkat];
              const perlu = b.tingkat === "kritis" || b.tingkat === "periksa";
              const terbuka = buka === b.nama || b.tingkat === "tidak-boleh";
              return (
                <li key={b.nama} className="px-4 py-3">
                  <button className="flex min-h-11 w-full items-center gap-2 text-left" onClick={() => setBuka(buka === b.nama ? null : b.nama)} aria-expanded={terbuka}>
                    <span className="flex-1 font-semibold">{b.nama}</span>
                    {perlu && catatan[kunci(b)]?.trim() && <Check size={16} className="text-sukses" aria-label="Bukti sudah dicatat" />}
                    <span className={`shrink-0 rounded-lg px-2 py-0.5 text-caption font-bold ring-1 ${lbl.kelas}`}>{lbl.teks}</span>
                    {b.tingkat !== "tidak-boleh" && <ChevronDown size={16} className={`shrink-0 text-teks-3 transition ${terbuka ? "rotate-180" : ""}`} />}
                  </button>
                  {terbuka && (
                    <div className="mt-2 space-y-2 text-sm">
                      <p className="text-teks-2">{b.alasan}</p>
                      {b.saran && <p className="font-semibold text-tinta">Saran: {b.saran}</p>}
                      {perlu && (
                        <input
                          aria-label={`Merek & nomor sertifikat halal ${b.nama}`}
                          className="input py-2 text-sm"
                          placeholder="Merek & no. sertifikat halal, mis. Rose Brand ID00110000..."
                          value={catatan[kunci(b)] ?? ""}
                          onChange={(e) => ubahCatatan(b, e.target.value)}
                        />
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-caption text-teks-3">Ketuk bahan untuk melihat alasan & mencatat mereknya. Nomor sertifikat bisa dicek di bpjph.halal.go.id/search.</p>

          <button className="tombol-2 mt-3 w-full" onClick={salin}>
            {disalin ? <><Check size={18} />Daftar bahan disalin</> : <><ClipboardCopy size={18} />Salin daftar bahan untuk SIHALAL</>}
          </button>
        </>
      )}

      </div>

      <div>
      <section className="mt-8 lg:mt-0">
        <div className="flex items-end justify-between">
          <h2 className="text-lg font-extrabold">Syarat self-declare</h2>
          <span className="text-sm font-bold text-brand-700">{selesai}/{SEMUA_SYARAT.length}</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-brand-100" aria-hidden>
          <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${(selesai / SEMUA_SYARAT.length) * 100}%` }} />
        </div>
        {SYARAT_SELF_DECLARE.map((g) => (
          <div key={g.grup} className="mt-4">
            <h3 className="mb-1 text-sm font-bold text-teks-2">{g.grup}</h3>
            <ul className="kartu divide-y divide-garis">
              {g.isi.map((s) => (
                <li key={s.id}>
                  <label className="flex cursor-pointer gap-3 px-4 py-3">
                    <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-brand-600" checked={!!syarat[s.id]} onChange={() => centang(s.id)} />
                    <span>
                      <span className={`block text-sm font-semibold ${syarat[s.id] ? "text-teks-3 line-through" : ""}`}>{s.t}</span>
                      {s.d && <span className="block text-caption text-teks-3">{s.d}</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-extrabold">Cara daftar di SIHALAL</h2>
        <ol className="mt-3 space-y-3">
          {LANGKAH_SIHALAL.map((l, i) => (
            <li key={l.t} className="flex gap-3">
              <span className="judul grid size-7 shrink-0 place-items-center rounded-full bg-brand-100 text-sm leading-none text-brand-700">{i + 1}</span>
              <span className="text-sm">
                <b className="block">{l.t}</b>
                <span className="text-teks-2">{l.d}</span>
                {l.url && (
                  <a href={l.url} target="_blank" rel="noreferrer" className="mt-1 flex min-h-11 items-center gap-1 font-semibold text-brand-700">
                    Buka {l.url.replace("https://", "")}<ExternalLink size={14} />
                  </a>
                )}
              </span>
            </li>
          ))}
        </ol>
      </section>
      </div>
      </div>

      <p className="mt-6 flex gap-2 rounded-xl bg-kertas px-3 py-2 text-caption text-teks-2">
        <Info size={16} className="shrink-0" aria-hidden />
        Hasil cek ini panduan awal, bukan keputusan halal. Keputusan tetap lewat Pendamping PPH, Komite Fatwa, dan BPJPH. Syarat mengikuti Keputusan Kepala BPJPH No. 146/2025 (program SEHATI 2026); cek ulang di situs resmi BPJPH bila ada perubahan.
      </p>
    </main>
  );
}
