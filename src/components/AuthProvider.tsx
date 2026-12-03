"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adaSesi, db, saatSiap } from "@/lib/db";
import { pesanGalat } from "@/lib/galat";
import type { HargaOverride } from "@/lib/hitung";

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
  harga: HargaOverride;
  muatUlang: () => Promise<void>;
  /** Mengembalikan pesan galat bila gagal, atau null bila berhasil */
  simpanProfil: (p: Partial<Profil>) => Promise<string | null>;
  setHarga: (key: string, isiBeli: number, hargaBeli: number) => Promise<void>;
  resetHarga: (key: string) => Promise<void>;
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
  const [harga, setHargaState] = useState<HargaOverride>({});
  const [siap, setSiap] = useState(false);

  const muat = useCallback(async (u: User | null) => {
    if (!u) {
      setProfil(null);
      setHargaState(bacaLS(LS_HARGA, {}));
      setSiap(true);
      return;
    }
    const sb = await db();
    const [{ data: p }, { data: h }] = await Promise.all([
      sb.from("profiles").select("*").eq("id", u.id).maybeSingle(),
      sb.from("harga_bahan").select("bahan_key,isi_beli,harga_beli"),
    ]);
    setProfil(
      (p as Profil) ?? { id: u.id, nama: null, nama_usaha: null, whatsapp: null, kota: null, checklist: {} },
    );
    const ov: HargaOverride = {};
    (h ?? []).forEach((r: { bahan_key: string; isi_beli: number; harga_beli: number }) => {
      ov[r.bahan_key] = { isiBeli: Number(r.isi_beli), hargaBeli: Number(r.harga_beli) };
    });
    setHargaState(ov);
    setSiap(true);
  }, []);

  useEffect(() => {
    let batal = false;
    let lepas: (() => void) | undefined;
    const pasang = (sb: SupabaseClient) => {
      const { data: sub } = sb.auth.onAuthStateChange((evt, session) => {
        if (evt === "SIGNED_IN" || evt === "SIGNED_OUT" || evt === "USER_UPDATED") {
          const u = session?.user ?? null;
          setUser(u);
          muat(u);
        }
      });
      lepas = () => sub.subscription.unsubscribe();
    };
    if (adaSesi()) {
      db()
        .then((sb) => {
          if (batal) return null;
          pasang(sb);
          return sb.auth.getUser();
        })
        .then((r) => {
          if (batal || !r) return;
          setUser(r.data.user);
          muat(r.data.user);
        })
        .catch(() => {
          if (!batal) muat(null);
        });
    } else {
      // Tamu: tidak perlu memuat Supabase. Bila nanti dimuat (mis. di halaman Masuk), langsung pantau sesinya.
      muat(null);
      lepas = saatSiap((sb) => {
        if (!batal) pasang(sb);
      });
    }
    return () => {
      batal = true;
      lepas?.();
    };
  }, [muat]);

  const simpanProfil = async (p: Partial<Profil>) => {
    if (!user) {
      if (p.checklist) tulisLS(LS_CHECK, p.checklist);
      setProfil((old) => (old ? { ...old, ...p } : old));
      return null;
    }
    const lama = profil;
    const baru = { ...(profil ?? {}), ...p, id: user.id } as Profil;
    setProfil(baru);
    const { error } = await (await db()).from("profiles").upsert(baru);
    if (error) {
      setProfil(lama);
      return pesanGalat(error);
    }
    return null;
  };

  const setHarga = async (key: string, isiBeli: number, hargaBeli: number) => {
    const ov = { ...harga, [key]: { isiBeli, hargaBeli } };
    setHargaState(ov);
    if (user) {
      await (await db()).from("harga_bahan").upsert({ user_id: user.id, bahan_key: key, isi_beli: isiBeli, harga_beli: hargaBeli });
    } else tulisLS(LS_HARGA, ov);
  };

  const resetHarga = async (key: string) => {
    const ov = { ...harga };
    delete ov[key];
    setHargaState(ov);
    if (user) await (await db()).from("harga_bahan").delete().eq("bahan_key", key);
    else tulisLS(LS_HARGA, ov);
  };

  return (
    <AuthCtx.Provider
      value={{ user, profil, siap, harga, muatUlang: () => muat(user), simpanProfil, setHarga, resetHarga }}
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
