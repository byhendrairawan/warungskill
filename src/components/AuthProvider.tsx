"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adaSesi, db, saatSiap } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import { laporGalat } from "@/lib/lapor";
import type { HargaOverride } from "@/lib/hitung";
import { LS_WILAYAH, faktorWilayah, gabungHarga } from "@/lib/wilayah";
import { LS_REF, kodeSah } from "@/lib/referral";
import { galatJaringan } from "@/lib/antrean";

export type Profil = {
  id: string;
  nama: string | null;
  nama_usaha: string | null;
  whatsapp: string | null;
  kota: string | null;
  checklist: Record<string, boolean>;
};

type Ctx = {
  user: User | null;
  profil: Profil | null;
  siap: boolean;
  /** Harga yang dipakai semua hitungan: harga wilayah + harga yang diisi sendiri */
  harga: HargaOverride;
  /** Hanya harga yang diisi sendiri oleh pengguna (untuk menandai & mengembalikan ke bawaan) */
  hargaSendiri: HargaOverride;
  /** Wilayah harga bahan (lihat lib/wilayah), null = harga bawaan (Jawa) */
  wilayah: string | null;
  setWilayah: (k: string | null) => void;
  muatUlang: () => Promise<void>;
  /** Mengembalikan pesan galat bila gagal, atau null bila berhasil */
  simpanProfil: (p: Partial<Profil>) => Promise<string | null>;
  /** Mengembalikan pesan galat bila gagal, atau null bila berhasil */
  setHarga: (key: string, isiBeli: number, hargaBeli: number) => Promise<string | null>;
  resetHarga: (key: string) => Promise<string | null>;
  /** true bila data akun gagal dimuat (perlu muat ulang) */
  galatProfil: boolean;
};

const AuthCtx = createContext<Ctx | null>(null);
const LS_HARGA = "ws_harga";
const LS_CHECK = "ws_checklist";

function bacaLS<T>(k: string, def: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : def;
  } catch {
    return def;
  }
}
function tulisLS(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profil, setProfil] = useState<Profil | null>(null);
  const [harga, setHargaLayar] = useState<HargaOverride>({});
  // Harga terbaru untuk perubahan beruntun (menyimpan satu struk = belasan setHarga berturut-turut): `harga` di
  // dalam fungsi masih nilai saat layar terakhir digambar, jadi tiap simpanan akan menimpa yang sebelumnya.
  const hargaKini = useRef<HargaOverride>({});
  const setHargaState = useCallback((h: HargaOverride) => {
    hargaKini.current = h;
    setHargaLayar(h);
  }, []);
  const kembalikanHarga = (key: string, lama: HargaOverride[string] | undefined) => {
    const h = { ...hargaKini.current };
    if (lama) h[key] = lama;
    else delete h[key];
    setHargaState(h);
  };
  const [wilayah, setWilayahState] = useState<string | null>(null);
  useEffect(() => {
    setWilayahState(bacaLS<string | null>(LS_WILAYAH, null));
    // Link ajak teman (?ref=kode): simpan dulu, dicatat setelah pengguna mendaftar / masuk
    const ref = new URLSearchParams(window.location.search).get("ref")?.toLowerCase();
    if (kodeSah(ref)) tulisLS(LS_REF, ref);
  }, []);
  const setWilayah = (k: string | null) => {
    setWilayahState(k);
    if (k) tulisLS(LS_WILAYAH, k);
    else
      try {
        localStorage.removeItem(LS_WILAYAH);
      } catch {}
  };
  const hargaGabung = useMemo(() => gabungHarga(faktorWilayah(wilayah), harga), [wilayah, harga]);

  // Catat referral sekali setelah masuk (fungsi database menolak akun lama & kode sendiri)
  useEffect(() => {
    if (!user) return;
    const ref = bacaLS<string | null>(LS_REF, null);
    if (!kodeSah(ref)) return;
    db()
      .then((sb) => sb.rpc("klaim_referral", { p_kode: ref }))
      .then(({ error }) => {
        if (error && galatJaringan(error)) return; // coba lagi lain kali
        localStorage.removeItem(LS_REF);
      })
      .catch(() => {});
  }, [user]);
  const [siap, setSiap] = useState(false);
  const [galatProfil, setGalatProfil] = useState(false); // profil gagal dimuat (mis. sinyal putus)

  const [galatHarga, setGalatHarga] = useState(false); // harga bahan gagal dimuat: yang tampil bukan harga pengguna
  const putaran = useRef(0);

  const muat = useCallback(async (u: User | null) => {
    const urutan = ++putaran.current;
    if (!u) {
      setProfil(null);
      setHargaState(bacaLS(LS_HARGA, {}));
      setGalatProfil(false);
      setGalatHarga(false);
      setSiap(true);
      return;
    }
    try {
      const sb = await db();
      const [rp, rh] = await Promise.all([
        sb.from("profiles").select("*").eq("id", u.id).maybeSingle(),
        sb.from("harga_bahan").select("bahan_key,isi_beli,harga_beli"),
      ]);
      if (urutan !== putaran.current) return; // akun sudah berganti selama menunggu
      if (rp.error) throw rp.error;
      setProfil((rp.data as Profil) ?? { id: u.id, nama: null, nama_usaha: null, whatsapp: null, kota: null, checklist: {} });
      setGalatProfil(false);
      setGalatHarga(!!rh.error);
      if (rh.error) {
        laporGalat(rh.error, "muat-harga-bahan");
        return; // harga yang sudah tampil jangan dikosongkan
      }
      const ov: HargaOverride = {};
      (rh.data ?? []).forEach((r: { bahan_key: string; isi_beli: number; harga_beli: number }) => {
        ov[r.bahan_key] = { isiBeli: Number(r.isi_beli), hargaBeli: Number(r.harga_beli) };
      });
      setHargaState(ov);
    } catch (e) {
      if (urutan !== putaran.current) return;
      // Jangan tampilkan profil kosong seolah-olah benar: nanti tersimpan menimpa data asli.
      laporGalat(e, "muat-profil");
      setGalatProfil(true);
    } finally {
      setSiap(true);
    }
  }, [setHargaState]);

  // Supabase mengirim SIGNED_IN lagi setiap app dibuka kembali dari latar belakang (mis. habis menyalin nomor
  // dari WhatsApp). Untuk akun yang sama itu bukan kabar baru: memuat ulang akan menghapus isian yang sedang
  // diketik dan mengunduh ulang semua data halaman.
  const uidAktif = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    let batal = false;
    const pakai = (u: User | null, paksa = false) => {
      if (!paksa && uidAktif.current === (u?.id ?? null)) return;
      uidAktif.current = u?.id ?? null;
      setUser(u);
      muat(u);
    };
    let lepas: (() => void) | undefined;
    const pasang = (sb: SupabaseClient) => {
      const { data: sub } = sb.auth.onAuthStateChange((evt, session) => {
        if (evt === "SIGNED_IN" || evt === "SIGNED_OUT" || evt === "USER_UPDATED") {
          pakai(session?.user ?? null, evt === "USER_UPDATED");
        }
      });
      lepas = () => sub.subscription.unsubscribe();
    };
    if (adaSesi()) {
      // Sesi tersimpan di perangkat dibaca dulu (tanpa internet) supaya data akun langsung dimuat,
      // sambil server memastikan sesinya masih sah. Data tetap dilindungi aturan akses di server.
      let awal: User | null = null;
      db()
        .then(async (sb) => {
          if (batal) return;
          pasang(sb);
          try {
            awal = (await sb.auth.getSession()).data.session?.user ?? null;
          } catch {}
          if (batal) return;
          if (awal) pakai(awal);
          const { data, error } = await sb.auth.getUser();
          if (batal) return;
          // Tanpa sinyal, getUser tidak melempar galat melainkan menjawab "tidak ada akun". Itu bukan berarti
          // keluar: sesi di perangkat tetap dipakai supaya kasir jalan terus.
          if (awal && error && (error.name === "AuthRetryableFetchError" || galatJaringan(error))) return;
          pakai(data.user);
        })
        .catch(() => {
          if (!batal && !awal) pakai(null);
        });
    } else {
      // Tamu: tidak perlu memuat Supabase. Bila nanti dimuat (mis. di halaman Masuk), langsung pantau sesinya.
      pakai(null);
      lepas = saatSiap((sb) => {
        if (!batal) pasang(sb);
      });
    }
    return () => {
      batal = true;
      lepas?.();
    };
  }, [muat]);

  // Data akun gagal dimuat (sinyal putus saat app dibuka): coba lagi sendiri begitu internet atau app kembali
  const adaGalat = galatProfil || galatHarga;
  useEffect(() => {
    if (!adaGalat || !user) return;
    const coba = () => document.visibilityState === "visible" && navigator.onLine && void muat(user);
    window.addEventListener("online", coba);
    document.addEventListener("visibilitychange", coba);
    return () => {
      window.removeEventListener("online", coba);
      document.removeEventListener("visibilitychange", coba);
    };
  }, [adaGalat, user, muat]);

  const simpanProfil = async (p: Partial<Profil>) => {
    if (!user) {
      if (p.checklist) tulisLS(LS_CHECK, p.checklist);
      setProfil((old) => (old ? { ...old, ...p } : old));
      return null;
    }
    if (galatProfil) return "Data akun belum termuat. Periksa internet lalu muat ulang halaman.";
    const lama = profil;
    setProfil({ ...(profil ?? {}), ...p, id: user.id } as Profil);
    // Kirim hanya kolom yang berubah, supaya kolom lain di database tidak ikut tertimpa
    try {
      const { error } = await (await db()).from("profiles").upsert({ ...p, id: user.id });
      if (error) throw error;
      return null;
    } catch (e) {
      setProfil(lama);
      return pesanGalat(e);
    }
  };

  /** Mengembalikan pesan galat bila gagal tersimpan (harga di layar dikembalikan), atau null. */
  const setHarga = async (key: string, isiBeli: number, hargaBeli: number) => {
    const lama = hargaKini.current[key];
    const ov = { ...hargaKini.current, [key]: { isiBeli, hargaBeli } };
    setHargaState(ov);
    if (!user) {
      tulisLS(LS_HARGA, ov);
      return null;
    }
    try {
      const { error } = await (await db()).from("harga_bahan").upsert({ user_id: user.id, bahan_key: key, isi_beli: isiBeli, harga_beli: hargaBeli });
      if (error) throw error;
      return null;
    } catch (e) {
      kembalikanHarga(key, lama);
      return pesanGalat(e);
    }
  };

  const resetHarga = async (key: string) => {
    const lama = hargaKini.current[key];
    const ov = { ...hargaKini.current };
    delete ov[key];
    setHargaState(ov);
    if (!user) {
      tulisLS(LS_HARGA, ov);
      return null;
    }
    try {
      const { error } = await (await db()).from("harga_bahan").delete().eq("bahan_key", key);
      if (error) throw error;
      return null;
    } catch (e) {
      kembalikanHarga(key, lama);
      return pesanGalat(e);
    }
  };

  return (
    <AuthCtx.Provider
      value={{ user, profil, siap, harga: hargaGabung, hargaSendiri: harga, wilayah, setWilayah, galatProfil: adaGalat, muatUlang: () => muat(user), simpanProfil, setHarga, resetHarga }}
    >
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const c = useContext(AuthCtx);
  if (!c) throw new Error("useAuth di luar AuthProvider");
  return c;
}

/** Checklist yang tetap jalan walau belum login (disimpan di perangkat) */
export function useChecklist() {
  const { user, profil, simpanProfil } = useAuth();
  const [lokal, setLokal] = useState<Record<string, boolean>>({});
  useEffect(() => {
    setLokal(bacaLS(LS_CHECK, {}));
  }, []);
  const data = user ? (profil?.checklist ?? {}) : lokal;
  const toggle = (k: string) => {
    const baru = { ...data, [k]: !data[k] };
    if (user) simpanProfil({ checklist: baru });
    else {
      setLokal(baru);
      tulisLS(LS_CHECK, baru);
    }
  };
  return { data, toggle };
}
