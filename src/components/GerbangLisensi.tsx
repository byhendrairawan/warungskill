"use client";
// Gerbang lisensi: app hanya bisa dipakai akun pembeli. Status "aktif" disimpan di perangkat
// (maks 14 hari) supaya app langsung terbuka dan kasir tetap jalan walau sinyal hilang.
import { lupakanSemua } from "@/lib/ingat";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { KeyRound, LogOut, MessageCircle, MonitorSmartphone, ShoppingBag, WifiOff } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { Logo, LogoIkon } from "@/components/Logo";
import { adaSesi, db, hapusSesi } from "@/lib/db";
import { galatJaringan, idBaru } from "@/lib/antrean";
import { aturJadwal } from "@/lib/pengingat";
import { laporGalat } from "@/lib/lapor";
import {
  LINK_BELI, LS_LISENSI, LS_PERANGKAT, WA_ADMIN, cacheMasihBerlaku, namaPerangkat,
  type HasilLisensi, type PerangkatAktif, type StatusLisensi,
} from "@/lib/lisensi";

type CtxLisensi = { status: StatusLisensi | "memuat" | "offline"; admin: boolean; cekUlang: () => void };
const Ctx = createContext<CtxLisensi>({ status: "memuat", admin: false, cekUlang: () => {} });
export const useLisensi = () => useContext(Ctx);

/** Halaman yang tetap terbuka tanpa lisensi */
const BEBAS = ["/masuk"];

type Cache = { uid: string; status: string; admin?: boolean; waktu: number };

export function idPerangkat(baru = false): string {
  try {
    let id = baru ? null : localStorage.getItem(LS_PERANGKAT);
    if (!id || !/^[0-9a-f-]{36}$/.test(id)) {
      id = idBaru();
      localStorage.setItem(LS_PERANGKAT, id);
    }
    return id;
  } catch {
    return idBaru();
  }
}
function bacaCache(): Cache | null {
  try {
    return JSON.parse(localStorage.getItem(LS_LISENSI) || "null") as Cache | null;
  } catch {
    return null;
  }
}
export function hapusCacheLisensi() {
  try {
    localStorage.removeItem(LS_LISENSI);
  } catch {}
}

/** Keluar dari akun dan lepaskan slot perangkat ini */
export async function keluarAkun() {
  hapusCacheLisensi();
  lupakanSemua();
  aturJadwal("po-", []); // pengingat berisi nama pelanggan; dibuat lagi saat halaman Pesanan dibuka
  try {
    const sb = await db();
    try {
      await sb.from("perangkat").delete().eq("id", idPerangkat());
    } catch {}
    // "local": hanya perangkat ini. Bawaannya "global", yang ikut mengeluarkan perangkat kedua.
    await sb.auth.signOut({ scope: "local" });
  } catch {}
  // Sinyal putus: supabase-js membiarkan sesinya tersimpan. Keluar tetap harus keluar.
  hapusSesi();
}

export function GerbangLisensi({ children, nav }: { children: React.ReactNode; nav: React.ReactNode }) {
  const path = usePathname() || "/";
  const { user, siap } = useAuth();
  const [hasil, setHasil] = useState<HasilLisensi | null>(null);
  const [status, setStatus] = useState<CtxLisensi["status"]>("memuat");
  const [admin, setAdmin] = useState(false);
  const [putaran, setPutaran] = useState(0);
  // true sampai tahap 1 selesai. Selama itu tampilan mengikuti tanda <html data-lisensi> yang dipasang
  // skrip kecil di <head> SEBELUM JavaScript app dimuat, jadi pembeli langsung melihat isi halaman
  // (bukan layar "Memeriksa akses…") begitu HTML tiba.
  const [awal, setAwal] = useState(true);
  const cekUlang = useCallback(() => setPutaran((n) => n + 1), []);

  // Tahap 1 (instan, tanpa internet): tanpa cookie sesi = tamu; ada status aktif tersimpan = langsung buka.
  useEffect(() => {
    setAwal(false);
    if (!adaSesi()) return setStatus("tamu");
    const c = bacaCache();
    if (cacheMasihBerlaku(c)) {
      setStatus("aktif");
      setAdmin(!!c?.admin);
    }
  }, []);

  // Tahap 2: begitu akun diketahui, cek ke server (di belakang layar bila sudah terbuka dari tahap 1).
  // Tidak menunggu profil selesai dimuat: cek lisensi dan profil berjalan bersamaan.
  const uid = user?.id ?? null;
  const tanpaAkun = siap && !uid;
  useEffect(() => {
    if (!uid && !tanpaAkun) return;
    const c = bacaCache();
    if (!uid) {
      // Ada cookie tapi akun tak termuat: biasanya sinyal putus/lemah. Tetap buka bila status tersimpan
      // masih berlaku (data tetap dilindungi di server; halaman yang butuh akun menampilkan ajakan masuk).
      const offline = typeof navigator !== "undefined" && navigator.onLine === false;
      if (adaSesi() && cacheMasihBerlaku(c)) setStatus("aktif");
      else setStatus(adaSesi() && offline ? "offline" : "tamu");
      return;
    }
    let batal = false;
    const percaya = cacheMasihBerlaku(c) && c?.uid === uid;
    if (!percaya) setStatus("memuat");

    const cek = async (ulang = false): Promise<void> => {
      try {
        const sb = await db();
        const { data, error } = await sb.rpc("cek_lisensi", { p_perangkat: idPerangkat(ulang), p_nama: namaPerangkat(navigator.userAgent) });
        if (batal) return;
        if (error) {
          // SQL lisensi belum dijalankan: app tetap terbuka seperti sebelumnya
          if (error.code === "PGRST202" || error.code === "42883") {
            setHasil({ status: "belum_disiapkan" });
            return setStatus("belum_disiapkan");
          }
          throw error;
        }
        const h = data as HasilLisensi;
        if (h.status === "perangkat_baru" && !ulang) return cek(true);
        setHasil(h);
        setStatus(h.status);
        setAdmin(!!h.admin);
        try {
          if (h.status === "aktif") localStorage.setItem(LS_LISENSI, JSON.stringify({ uid, status: "aktif", admin: !!h.admin, waktu: Date.now() } satisfies Cache));
          else hapusCacheLisensi();
        } catch {}
      } catch (e) {
        if (batal) return;
        if (!galatJaringan(e)) laporGalat(e, "cek-lisensi");
        if (!percaya) setStatus("offline");
      }
    };
    cek();
    return () => {
      batal = true;
    };
  }, [uid, tanpaAkun, putaran]);

  const bebas = BEBAS.some((p) => path === p || path.startsWith(p + "/"));
  const boleh = status === "aktif" || status === "belum_disiapkan";

  // Isi halaman selalu di posisi yang sama di pohon komponen, supaya tidak dipasang ulang (dan memuat
  // data dua kali) saat status berubah dari memuat ke aktif.
  const tampilIsi = awal || boleh || bebas || status === "memuat";
  const kelasIsi = boleh ? "lg:pl-64" : bebas ? undefined : awal ? "lg:pl-64 gerbang-pra" : "hidden";
  let layar: React.ReactNode = null;
  if (awal && !bebas) layar = <LayarMemuat pra />;
  else if (!boleh && !bebas) layar = status === "memuat" ? <LayarMemuat /> : <div className="mx-auto max-w-xl px-4"><LayarTerkunci status={status} hasil={hasil} email={user?.email} cekUlang={cekUlang} /></div>;
  const isi = (
    <>
      {layar}
      {tampilIsi && <div className={kelasIsi}>{children}</div>}
      {(awal || boleh) && <div className={awal ? "gerbang-pra" : undefined}>{nav}</div>}
    </>
  );

  return <Ctx.Provider value={{ status, admin, cekUlang }}>{isi}</Ctx.Provider>;
}

function LayarMemuat({ pra = false }: { pra?: boolean }) {
  return (
    <div className={`grid min-h-[70dvh] place-items-center${pra ? " gerbang-tunggu" : ""}`} role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-sm font-semibold text-teks-2">
        <LogoIkon size={56} className="animate-pulse" />
        Memeriksa akses…
      </div>
    </div>
  );
}

function linkWa(teks: string) {
  return WA_ADMIN ? `https://wa.me/${WA_ADMIN}?text=${encodeURIComponent(teks)}` : null;
}

function LayarTerkunci({ status, hasil, email, cekUlang }: { status: CtxLisensi["status"]; hasil: HasilLisensi | null; email?: string; cekUlang: () => void }) {
  const wa = linkWa(`Halo admin WarungSkill, saya butuh bantuan akses. Email akun saya: ${email ?? "-"}`);
  const beli = LINK_BELI || linkWa("Halo, saya mau beli akses WarungSkill.");

  if (status === "tamu")
    return (
      <Kartu ikon={KeyRound} judul="Masuk untuk memakai WarungSkill" teks="App ini khusus pembeli. Masuk dengan email dan kata sandi yang kamu buat dari link aktivasi.">
        <Link href="/masuk" className="tombol w-full">Masuk</Link>
        {beli && <a href={beli} className="tombol-2 w-full" target="_blank" rel="noopener"><ShoppingBag size={18} /> Belum punya akses? Beli di sini</a>}
      </Kartu>
    );

  if (status === "offline")
    return (
      <Kartu ikon={WifiOff} judul="Perlu internet sebentar" teks="Akses akunmu perlu dicek sekali dulu. Setelah itu app tetap bisa dipakai tanpa sinyal sampai 14 hari.">
        <button onClick={cekUlang} className="tombol w-full">Coba lagi</button>
      </Kartu>
    );

  if (status === "perangkat_penuh") return <PerangkatPenuh daftar={hasil?.perangkat ?? []} maks={hasil?.maks ?? 2} cekUlang={cekUlang} wa={wa} />;

  const dicabut = status === "dicabut";
  return (
    <Kartu
      ikon={KeyRound}
      judul={dicabut ? "Akses akun ini sudah tidak aktif" : "Akun ini belum punya akses"}
      teks={dicabut
        ? "Akses berhenti bila pesanannya dibatalkan atau dananya dikembalikan. Hubungi admin bila menurutmu ini keliru."
        : `Email ${email ?? ""} belum terdaftar sebagai pembeli. Bila kamu sudah membayar, pastikan memakai email yang sama dengan saat checkout, atau hubungi admin.`}
    >
      {!dicabut && beli && <a href={beli} className="tombol w-full" target="_blank" rel="noopener"><ShoppingBag size={18} /> Beli akses WarungSkill</a>}
      {wa && <a href={wa} className="tombol-2 w-full" target="_blank" rel="noopener"><MessageCircle size={18} /> Hubungi admin</a>}
      <TombolKeluar />
    </Kartu>
  );
}

function PerangkatPenuh({ daftar, maks, cekUlang, wa }: { daftar: PerangkatAktif[]; maks: number; cekUlang: () => void; wa: string | null }) {
  const [proses, setProses] = useState<string | null>(null);
  const [galat, setGalat] = useState("");
  const keluarkan = async (id: string) => {
    setProses(id);
    setGalat("");
    const { error } = await db()
      .then((sb) => sb.from("perangkat").delete().eq("id", id))
      .catch((e: unknown) => ({ error: e }));
    setProses(null);
    if (error) return setGalat("Gagal mengeluarkan perangkat. Periksa internet lalu coba lagi.");
    cekUlang();
  };
  return (
    <Kartu ikon={MonitorSmartphone} judul={`Akunmu sudah dipakai di ${maks} perangkat`} teks={`Satu akun bisa dipakai di ${maks} perangkat sekaligus (misalnya HP dan laptop). Keluarkan salah satu untuk memakai perangkat ini.`}>
      <ul className="w-full divide-y divide-garis rounded-2xl bg-white ring-1 ring-garis">
        {daftar.map((p) => (
          <li key={p.id} className="flex items-center gap-3 p-3 text-left">
            <span className="flex-1">
              <span className="block text-sm font-bold">{p.nama}</span>
              <span className="block text-xs text-teks-3">Terakhir dipakai {new Date(p.terakhir_aktif).toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            </span>
            <button onClick={() => keluarkan(p.id)} disabled={!!proses} className="tombol-2 min-h-11 px-3 text-sm">{proses === p.id ? "…" : "Keluarkan"}</button>
          </li>
        ))}
      </ul>
      {galat && <p role="alert" className="text-sm font-semibold text-bahaya">{galat}</p>}
      {wa && <a href={wa} className="text-sm font-bold text-brand-700 underline-offset-2 hover:underline" target="_blank" rel="noopener">Butuh bantuan? Hubungi admin</a>}
      <TombolKeluar />
    </Kartu>
  );
}

function TombolKeluar() {
  return (
    <button onClick={async () => { await keluarAkun(); window.location.href = "/masuk?mode=masuk"; }} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-teks-2">
      <LogOut size={16} /> Keluar & ganti akun
    </button>
  );
}

function Kartu({ ikon: Ikon, judul, teks, children }: { ikon: typeof KeyRound; judul: string; teks: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-[85dvh] flex-col items-center justify-center py-8">
      <Logo className="mb-5" />
      <div className="kartu flex w-full max-w-md flex-col items-center gap-3 p-6 text-center">
        <Ikon size={32} strokeWidth={1.75} className="text-brand-700" aria-hidden />
        <h1 className="text-xl font-extrabold leading-snug">{judul}</h1>
        <p className="text-sm text-teks-2">{teks}</p>
        <div className="mt-2 flex w-full flex-col items-center gap-2">{children}</div>
      </div>
    </main>
  );
}
