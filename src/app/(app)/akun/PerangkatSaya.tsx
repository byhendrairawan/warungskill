"use client";
// Daftar perangkat yang sedang memakai akun ini (maks 2). Bisa mengeluarkan perangkat lama.
import { useEffect, useState } from "react";
import { MonitorSmartphone } from "lucide-react";
import { db } from "@/lib/db";
import { idPerangkat, useLisensi } from "@/components/GerbangLisensi";
import type { PerangkatAktif } from "@/lib/lisensi";

export function PerangkatSaya() {
  const { status } = useLisensi();
  const [daftar, setDaftar] = useState<PerangkatAktif[] | null>(null);
  const [ini, setIni] = useState("");
  const muat = async () => {
    const batas = new Date(Date.now() - 30 * 864e5).toISOString();
    const { data, error } = await (await db()).from("perangkat").select("id,nama,terakhir_aktif").gt("terakhir_aktif", batas).order("terakhir_aktif", { ascending: false });
    if (!error) setDaftar(data as PerangkatAktif[]);
  };
  useEffect(() => {
    if (status !== "aktif") return;
    setIni(idPerangkat());
    muat();
  }, [status]);
  if (!daftar || daftar.length === 0) return null;
  return (
    <section className="kartu mt-4 p-4">
      <h2 className="flex items-center gap-2 font-extrabold"><MonitorSmartphone size={18} /> Perangkat yang memakai akun ini</h2>
      <p className="mt-1 text-caption text-teks-2">Satu akun bisa dipakai di 2 perangkat sekaligus, misalnya HP dan laptop.</p>
      <ul className="mt-3 divide-y divide-garis">
        {daftar.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2">
            <span className="flex-1">
              <span className="block text-sm font-bold">{p.nama}{p.id === ini && <span className="ml-2 rounded-full bg-sukses-50 px-2 py-0.5 text-caption text-sukses">Perangkat ini</span>}</span>
              <span className="block text-caption text-teks-3">Terakhir dipakai {new Date(p.terakhir_aktif).toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            </span>
            {p.id !== ini && (
              <button onClick={async () => { await (await db()).from("perangkat").delete().eq("id", p.id); muat(); }} className="tombol-2 min-h-11 px-3 text-sm">Keluarkan</button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
