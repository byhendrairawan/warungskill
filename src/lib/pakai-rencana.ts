"use client";
// Menyimpan Rencana Usaha: selalu di perangkat dulu, lalu ke akun. Yang terakhir diubah yang dipakai.
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { tabelBelumAda } from "@/components/TabJualan";
import { galatJaringan } from "@/lib/antrean";
import { ambil, db } from "@/lib/db";
import { laporGalat } from "@/lib/lapor";
import { RENCANA_KOSONG, rapikanRencana, type Rencana } from "@/lib/rencana";

const LS = "ws_rencana_usaha";
type Lokal = { uid: string | null; isi: Rencana; waktu: number };

function baca(uid: string | null): Lokal | null {
  try {
    const x = JSON.parse(localStorage.getItem(LS) ?? "null") as Lokal | null;
    // HP yang dipakai bergantian: rencana akun lain jangan ikut tampil. Yang dibuat sebelum masuk dibawa ke akun.
    if (!x || typeof x.waktu !== "number" || (x.uid && x.uid !== uid)) return null;
    return { uid: x.uid, isi: rapikanRencana(x.isi), waktu: x.waktu };
  } catch {
    return null;
  }
}
function tulis(x: Lokal) {
  try {
    localStorage.setItem(LS, JSON.stringify(x));
  } catch {}
}
const kirim = async (uid: string, x: Lokal) => {
  const { error } = await (await db()).from("rencana_usaha").upsert({ user_id: uid, isi: x.isi, diubah: new Date(x.waktu).toISOString() });
  if (error) throw error;
};

/** null = belum pernah diisi. `siap` baru true setelah perangkat dan akun sama-sama diperiksa. */
export function useRencana() {
  const { user, siap: siapAkun } = useAuth();
  const uid = user?.id ?? null;
  const [d, setD] = useState<Lokal | null>(null);
  const [siap, setSiap] = useState(false);
  const [tempat, setTempat] = useState<"akun" | "perangkat">("perangkat");
  const tunda = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const kini = useRef<Lokal | null>(null);

  const keAkun = useCallback((x: Lokal) => {
    if (!uid) return;
    kirim(uid, x)
      .then(() => setTempat("akun"))
      .catch((e) => {
        setTempat("perangkat");
        if (!tabelBelumAda(e) && !galatJaringan(e)) laporGalat(e, "rencana:simpan");
      });
  }, [uid]);

  useEffect(() => {
    if (!siapAkun) return;
    let batal = false;
    const lokal = baca(uid);
    kini.current = lokal;
    setD(lokal);
    if (!uid) return setSiap(true);
    ambil((sb) => sb.from("rencana_usaha").select("isi,diubah").eq("user_id", uid).maybeSingle())
      .then((x) => {
        if (batal) return;
        const s = x as { isi: unknown; diubah: string } | null;
        const waktu = s ? Date.parse(s.diubah) || 0 : 0;
        const k = kini.current; // bisa sudah diubah selama menunggu server
        if (s && (!k || waktu >= k.waktu)) {
          const baru = { uid, isi: rapikanRencana(s.isi), waktu };
          kini.current = baru;
          tulis(baru);
          setD(baru);
          setTempat("akun");
        } else if (k) keAkun(k);
      })
      .catch((e) => {
        if (!tabelBelumAda(e) && !galatJaringan(e)) laporGalat(e, "rencana:muat");
      })
      .finally(() => !batal && setSiap(true));
    return () => {
      batal = true;
    };
  }, [uid, siapAkun, keAkun]);

  const ubah = useCallback((p: Partial<Rencana>) => {
    const baru: Lokal = { uid, isi: rapikanRencana({ ...(kini.current?.isi ?? RENCANA_KOSONG), ...p }), waktu: Date.now() };
    kini.current = baru;
    tulis(baru);
    setD(baru);
    clearTimeout(tunda.current);
    tunda.current = setTimeout(() => {
      tunda.current = undefined;
      keAkun(baru);
    }, 900);
  }, [uid, keAkun]);

  // Pindah halaman sebelum sempat terkirim: kirim sekarang
  useEffect(() => {
    return () => {
      if (!tunda.current) return;
      clearTimeout(tunda.current);
      tunda.current = undefined;
      if (kini.current) keAkun(kini.current);
    };
  }, [keAkun]);

  return { rencana: d?.isi ?? null, siap, ubah, tempat };
}
