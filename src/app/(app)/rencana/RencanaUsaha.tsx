"use client";
import { ArrowDown, MessagesSquare, Printer } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { AngkaMuat } from "@/components/AngkaMuat";
import { useAuth } from "@/components/AuthProvider";
import { Chip, KartuStat, Kolom, Kotak, RupiahInput, Tombol } from "@/components/dasar";
import { Header } from "@/components/Nav";
import { Memuat, NumInput } from "@/components/ui";
import { useKonfirmasi } from "@/components/Umpan";
import { ALAT_MAP } from "@/data/bahan";
import { angka, rupiah } from "@/lib/hitung";
import { useKatalog } from "@/lib/katalog";
import { useRencana } from "@/lib/pakai-rencana";
import { CARA_JUAL, hitungRencana, nilaiRencana, periksaRencana, RENCANA_KOSONG, rencanaTerisi, type CaraJual, type Rencana } from "@/lib/rencana";
import { CetakRencana } from "./CetakRencana";
import { hargaAlat, isiDariResep, PilihMenu } from "./PilihMenu";

const Bagian = ({ judul, children }: { judul: string; children: ReactNode }) => (
  <section className="kartu space-y-3 p-4">
    <h2 className="text-lg font-extrabold">{judul}</h2>
    {children}
  </section>
);
const Baris = ({ t, n, tebal, merah }: { t: ReactNode; n: ReactNode; tebal?: boolean; merah?: boolean }) => (
  <div className={`flex items-baseline justify-between gap-3 py-2 text-sm ${tebal ? "font-bold" : ""}`}>
    <dt className={`min-w-0 ${tebal ? "" : "text-teks-2"}`}>{t}</dt>
    <dd className={`text-right font-bold whitespace-nowrap ${merah ? "text-bahaya" : ""}`}>{n}</dd>
  </div>
);
const warna = (n: number) => (n > 0 ? "text-sukses" : n < 0 ? "text-bahaya" : "");
const NADA = { kosong: "info", jangan: "bahaya", perbaiki: "peringatan", siap: "sukses" } as const;

export default function RencanaUsaha() {
  const { profil, harga, siap: siapAkun } = useAuth();
  const { rencana, siap, ubah, tempat } = useRencana();
  const { resep } = useKatalog();
  const cari = useSearchParams();
  const router = useRouter();
  const konfirmasi = useKonfirmasi();
  const r = rencana ?? RENCANA_KOSONG;
  const minta = cari.get("resep");
  const sudah = useRef(false);

  // Datang dari halaman resep atau Ide Usaha: isi dari resep itu, tapi jangan menimpa rencana lain tanpa bertanya
  useEffect(() => {
    if (!minta || !resep || !siap || !siapAkun || sudah.current) return;
    sudah.current = true;
    const x = resep.find((y) => y.slug === minta);
    const lama = rencana?.menu.trim();
    const pakai = async () => {
      if (x && rencana?.resep !== x.slug && (!lama || (await konfirmasi({ judul: `Ganti rencana ke ${x.nama}?`, isi: `Rencana ${lama} akan diganti. Uang modal, jadwal, dan targetmu tetap.`, aksi: "Ganti", batal: "Tetap yang lama" })))) ubah(isiDariResep(x, harga));
      router.replace("/rencana", { scroll: false });
    };
    void pakai();
  }, [minta, resep, siap, siapAkun, rencana, harga, konfirmasi, ubah, router]);

  if (!siap) return <main><Header judul="Rencana Usaha" kembali="/mentor" /><Memuat /></main>;

  const terisi = rencanaTerisi(r);
  const h = hitungRencana(r);
  const p = periksaRencana(r, h);
  const nilai = nilaiRencana(r);
  const alatResep = resep?.find((x) => x.slug === r.resep)?.alat.filter((k) => ALAT_MAP[k]) ?? [];
  const beli = r.alatBeli.split(",").filter(Boolean);
  const pilihAlat = (k: string) => {
    const baru = beli.includes(k) ? beli.filter((x) => x !== k) : [...beli, k];
    ubah({ alatBeli: baru.join(","), alat: hargaAlat(baru) });
  };
  const uang = (k: "hpp" | "harga" | "modal" | "alat" | "belanja" | "lain" | "biayaBulanan" | "target", label: string, bantuan?: string) => (
    <Kolom label={label} bantuan={bantuan}><RupiahInput value={r[k]} onChange={(n) => ubah({ [k]: n } as Partial<Rencana>)} /></Kolom>
  );
  const jumlah = (k: "hasil" | "menitMasak" | "hariJualan" | "jamPerHari" | "porsi" | "komisi", label: string, bantuan?: string, desimal = false) => (
    <Kolom label={label} bantuan={bantuan}><NumInput desimal={desimal} className="input" value={r[k]} onChange={(n) => ubah({ [k]: n } as Partial<Rencana>)} /></Kolom>
  );
  const teks = (k: "menu" | "satuan" | "pembeli" | "pesaing", label: string, ph: string, maks: number) => (
    <Kolom label={label}><input className="input" value={r[k]} maxLength={maks} placeholder={ph} onChange={(e) => ubah({ [k]: e.target.value } as Partial<Rencana>)} /></Kolom>
  );

  return (
    <main>
      <div className="print:hidden">
        <Header judul="Rencana Usaha" kembali="/mentor" />
        <div className="dua-kolom">
          <div className="space-y-3 lg:order-2">
            <Bagian judul="1. Mau jual apa?">
              <PilihMenu resep={resep} pilih={ubah} />
              {teks("menu", "Nama menu", "mis. Risol mayo", 100)}
              <div className="grid grid-cols-1 gap-3 min-[340px]:grid-cols-2">
                {uang("hpp", "Modal per porsi")}
                {uang("harga", "Harga jual")}
                {jumlah("hasil", "Sekali masak jadi")}
                {teks("satuan", "Satuan", "porsi, pcs", 30)}
                {jumlah("menitMasak", "Lama masak (menit)")}
              </div>
              <Link href={r.resep ? `/hpp/baru?dari=${r.resep}` : "/hpp"} className="inline-flex min-h-11 items-center text-sm font-bold text-brand-700">Belum tahu modalnya? Hitung HPP</Link>
            </Bagian>
            <Bagian judul="2. Uang modal">
              {uang("modal", "Uang yang tersedia", "Yang kalau hilang tidak mengganggu kebutuhan rumah")}
              {alatResep.length > 0 && (
                <div>
                  <p className="label">Alat yang belum punya</p>
                  <div className="flex flex-wrap gap-2">{alatResep.map((k) => <Chip key={k} aktif={beli.includes(k)} onClick={() => pilihAlat(k)} className="h-auto text-left whitespace-normal">{ALAT_MAP[k].nama}</Chip>)}</div>
                </div>
              )}
              {uang("alat", "Beli alat")}
              {uang("belanja", "Belanja bahan pertama")}
              {uang("lain", "Persiapan lain", "Spanduk, contoh kemasan, ongkos")}
              {uang("biayaBulanan", "Biaya tetap per bulan", "Sewa, gaji, listrik tambahan. Isi 0 bila dari rumah")}
            </Bagian>
            <Bagian judul="3. Cara jualan">
              <div role="radiogroup" aria-label="Cara jualan" className="divide-y divide-garis">
                {(Object.keys(CARA_JUAL) as CaraJual[]).map((k) => (
                  <label key={k} className="flex min-h-14 cursor-pointer items-center gap-3 py-2">
                    <input type="radio" name="ru-cara" className="size-5 shrink-0 accent-brand-600" checked={r.cara === k} onChange={() => ubah({ cara: k, komisi: CARA_JUAL[k].komisi })} />
                    <span className="min-w-0"><span className="block text-sm font-bold">{CARA_JUAL[k].t}</span><span className="block text-caption text-teks-2">{CARA_JUAL[k].d}</span></span>
                  </label>
                ))}
              </div>
              {CARA_JUAL[r.cara].komisi > 0 && jumlah("komisi", "Potongan (%)", "Perkiraan. Sesuaikan dengan perjanjian atau aplikasimu", true)}
              <div className="grid grid-cols-1 gap-3 min-[340px]:grid-cols-2">
                {jumlah("hariJualan", "Hari jualan sebulan")}
                {jumlah("jamPerHari", "Jam kerja sehari", undefined, true)}
              </div>
            </Bagian>
            <Bagian judul="4. Pembeli dan target">
              {jumlah("porsi", `Perkiraan laku sehari (${r.satuan || "porsi"})`, "Isi angka yang rendah dulu, bukan angka harapan")}
              {uang("target", "Untung yang kamu mau per bulan")}
              {teks("pembeli", "Siapa pembelinya?", "mis. ibu-ibu komplek, anak SMP dekat rumah", 200)}
              {teks("pesaing", "Penjual serupa dan harganya", "mis. Bu Ani Rp3.000, warung pojok Rp2.500", 200)}
            </Bagian>
            <p className="px-1 text-caption text-teks-3">{tempat === "akun" ? "Tersimpan otomatis di akunmu." : "Tersimpan otomatis di perangkat ini."}</p>
            {/* HP: hasilnya di bawah formulir yang panjang. Tombol ini ikut turun selama mengisi, lalu berhenti di sini. */}
            {terisi && (
              <a href="#hasil" className="sticky bottom-[104px] z-20 mx-auto flex min-h-11 w-fit items-center justify-center gap-1.5 rounded-full bg-white px-5 text-sm font-bold text-brand-700 shadow-angkat ring-1 ring-garis lg:hidden">
                Lihat hasil hitungan<ArrowDown size={16} aria-hidden />
              </a>
            )}
          </div>

          <div className="mt-6 min-w-0 space-y-6 lg:mt-0">
            <section id="hasil" aria-labelledby="judul-hasil" className="scroll-mt-20">
              <h2 id="judul-hasil" className="mb-2 text-lg font-extrabold">Hasil hitungan</h2>
              <Kotak nada={NADA[nilai.k]} role="status">{nilai.t}</Kotak>
            </section>
            {terisi && (
              <>
                {p.length > 0 && (
                  <section aria-labelledby="judul-catatan">
                    <h2 id="judul-catatan" className="text-lg font-extrabold">Yang perlu dibereskan</h2>
                    <ul className="kartu mt-2 divide-y divide-garis">
                      {p.map((x) => (
                        <li key={x.k} className="px-4 py-3">
                          <p className={`font-bold ${x.nada === "bahaya" ? "text-bahaya" : ""}`}>{x.judul}</p>
                          <p className="mt-0.5 text-sm text-teks-2">{x.isi}</p>
                          {x.href && <Link href={x.href} className="-mb-2 inline-flex min-h-11 items-center text-sm font-bold text-brand-700">{x.aksi}</Link>}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                <section aria-labelledby="judul-porsi">
                  <h2 id="judul-porsi" className="text-lg font-extrabold">Per {r.satuan || "porsi"}</h2>
                  <div className="mt-2 grid grid-cols-1 gap-3 min-[340px]:grid-cols-3">
                    <KartuStat label="Modal" nilai={rupiah(r.hpp)} />
                    <KartuStat label={r.komisi > 0 ? "Kamu terima" : "Harga jual"} nilai={rupiah(h.terima)} />
                    <KartuStat label="Untung" nilai={rupiah(h.untungPorsi)} nada={h.untungPorsi > 0 ? "sukses" : "bahaya"} />
                  </div>
                </section>
                <section aria-labelledby="judul-keadaan">
                  <h2 id="judul-keadaan" className="text-lg font-extrabold">Sepi, biasa, ramai</h2>
                  <ul className="kartu mt-2 divide-y divide-garis">
                    {h.keadaan.map((k) => (
                      <li key={k.k} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-3 px-4 py-3">
                        <div>
                          <p className="font-bold">{k.t}</p>
                          <p className="text-caption text-teks-2">Laku {angka(k.porsi)} {r.satuan}{k.sisa > 0 ? `, sisa ${angka(k.sisa)}` : ""}</p>
                        </div>
                        <div className="text-right">
                          <p className={`font-extrabold ${warna(k.untungHari)}`}><AngkaMuat teks={rupiah(k.untungHari)} maks={1.125} /></p>
                          <p className="text-caption text-teks-2">sehari, {rupiah(k.untungBulan)} sebulan</p>
                          <p className="text-caption text-teks-2">{k.balikModal === null ? "Modal tidak kembali" : `Balik modal ${angka(k.balikModal)} hari jualan`}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-caption text-teks-3">Perkiraan, bukan janji. Sepi berarti laku separuh dari hari biasa{r.cara === "po" ? "" : " dan sisanya terbuang"}. Ramai berarti satu setengah kalinya, selama waktumu cukup.</p>
                </section>
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                  <section aria-labelledby="judul-modal">
                    <h2 id="judul-modal" className="text-lg font-extrabold">Modal awal</h2>
                    <dl className="kartu mt-2 divide-y divide-garis px-4 py-1">
                      <Baris t="Alat" n={rupiah(r.alat)} />
                      <Baris t="Belanja bahan pertama" n={rupiah(r.belanja)} />
                      <Baris t="Persiapan lain" n={rupiah(r.lain)} />
                      <Baris tebal t="Kebutuhan awal" n={rupiah(h.modalPakai)} />
                      <Baris t={h.cadangan < 0 ? "Kurang" : "Sisa untuk cadangan"} n={rupiah(Math.abs(h.cadangan))} merah={h.cadangan < 0} />
                    </dl>
                  </section>
                  <section aria-labelledby="judul-laku">
                    <h2 id="judul-laku" className="text-lg font-extrabold">Harus laku berapa?</h2>
                    <dl className="kartu mt-2 divide-y divide-garis px-4 py-1">
                      <Baris t="Supaya tidak rugi" n={h.porsiImpas === null ? "-" : `${angka(h.porsiImpas)} ${r.satuan}/hari`} />
                      <Baris t={`Untuk untung ${rupiah(r.target)} sebulan`} n={h.porsiTarget === null ? "-" : `${angka(h.porsiTarget)} ${r.satuan}/hari`} />
                      {h.kapasitas > 0 && <Baris t="Sanggup dimasak" n={`${angka(h.kapasitas)} ${r.satuan}/hari`} />}
                      {h.untungPerJam !== null && <Baris t="Untung per jam kerja" n={rupiah(h.untungPerJam)} merah={h.untungPerJam < 0} />}
                    </dl>
                  </section>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Tombol ikon={Printer} onClick={() => window.print()}>Simpan PDF / cetak</Tombol>
                  <Tombol varian="kedua" ikon={MessagesSquare} href="/alat/mentor?dari=rencana">Tanya mentor</Tombol>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {terisi && <CetakRencana r={r} h={h} p={p} usaha={profil?.nama_usaha || ""} />}
    </main>
  );
}
