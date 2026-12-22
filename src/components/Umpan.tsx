"use client";
/**
 * Umpan balik ke pengguna: dialog konfirmasi (pengganti window.confirm) dan toast (kabar singkat).
 * Pasang <PenyediaUmpan> sekali di layout; di halaman pakai useKonfirmasi() dan useToast().
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { kelasTombol } from "@/components/dasar";

type OpsiKonfirmasi = { judul: string; isi?: string; aksi?: string; batal?: string; bahaya?: boolean };
type JenisToast = "sukses" | "galat" | "info";
type Toast = { id: number; pesan: string; jenis: JenisToast; aksi?: { label: string; jalankan: () => void } };
type FungsiToast = ((pesan: string, opsi?: { jenis?: JenisToast; aksi?: Toast["aksi"] }) => void);

const CtxKonfirmasi = createContext<((o: OpsiKonfirmasi) => Promise<boolean>) | null>(null);
const CtxToast = createContext<FungsiToast | null>(null);

/** `if (!(await konfirmasi({ judul: "Hapus menu?", aksi: "Hapus", bahaya: true }))) return;` */
export function useKonfirmasi() {
  const c = useContext(CtxKonfirmasi);
  return c ?? (async (o: OpsiKonfirmasi) => window.confirm(o.isi ? `${o.judul}\n${o.isi}` : o.judul));
}

/** `toast("Tersimpan")`, `toast(pesan, { jenis: "galat" })` */
export function useToast(): FungsiToast {
  const c = useContext(CtxToast);
  return c ?? (() => {});
}

export function PenyediaUmpan({ children }: { children: React.ReactNode }) {
  const [opsi, setOpsi] = useState<OpsiKonfirmasi | null>(null);
  const jawab = useRef<((ya: boolean) => void) | null>(null);
  const konfirmasi = useCallback((o: OpsiKonfirmasi) => {
    jawab.current?.(false);
    setOpsi(o);
    return new Promise<boolean>((r) => { jawab.current = r; });
  }, []);
  const selesai = (ya: boolean) => {
    jawab.current?.(ya);
    jawab.current = null;
    setOpsi(null);
  };

  const [daftar, setDaftar] = useState<Toast[]>([]);
  const n = useRef(0);
  const toast = useCallback<FungsiToast>((pesan, o) => {
    const id = ++n.current;
    setDaftar((d) => [...d.slice(-2), { id, pesan, jenis: o?.jenis ?? "sukses", aksi: o?.aksi }]);
    setTimeout(() => setDaftar((d) => d.filter((t) => t.id !== id)), o?.aksi ? 6000 : 3500);
  }, []);

  return (
    <CtxKonfirmasi.Provider value={konfirmasi}>
      <CtxToast.Provider value={toast}>
        {children}
        <DialogKonfirmasi opsi={opsi} selesai={selesai} />
        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[100px] z-50 flex flex-col items-center gap-2 px-4 print:hidden lg:bottom-6 lg:pl-64">
          {daftar.map((t) => {
            const Ikon = t.jenis === "galat" ? XCircle : t.jenis === "info" ? AlertTriangle : CheckCircle2;
            return (
              <div key={t.id} role={t.jenis === "galat" ? "alert" : "status"} className="halaman-muncul pointer-events-auto flex max-w-md items-center gap-2.5 rounded-2xl bg-brand-900 py-2.5 pr-2 pl-3.5 text-sm font-semibold text-white shadow-angkat">
                <Ikon size={18} aria-hidden className={t.jenis === "galat" ? "text-[#FFB3B5]" : t.jenis === "info" ? "text-kunyit-400" : "text-[#9BE3B0]"} />
                <span className="flex-1 py-1">{t.pesan}</span>
                {t.aksi && (
                  <button type="button" onClick={() => { t.aksi!.jalankan(); setDaftar((d) => d.filter((x) => x.id !== t.id)); }} className="min-h-11 rounded-full px-3 font-bold text-kunyit-400 hover:bg-white/10">
                    {t.aksi.label}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </CtxToast.Provider>
    </CtxKonfirmasi.Provider>
  );
}

function DialogKonfirmasi({ opsi, selesai }: { opsi: OpsiKonfirmasi | null; selesai: (ya: boolean) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (opsi && !d.open) d.showModal();
    if (!opsi && d.open) d.close();
  }, [opsi]);
  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby="konfirmasi-judul"
      aria-describedby={opsi?.isi ? "konfirmasi-isi" : undefined}
      onCancel={(e) => { e.preventDefault(); selesai(false); }}
      onClick={(e) => e.target === e.currentTarget && selesai(false)}
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-3xl bg-white p-0 text-tinta shadow-angkat backdrop:bg-brand-900/45"
    >
      {opsi && (
        <div className="p-5">
          {opsi.bahaya && <span className="mb-3 grid size-11 place-items-center rounded-2xl bg-bahaya-50 text-bahaya"><AlertTriangle size={22} aria-hidden /></span>}
          <h2 id="konfirmasi-judul" className="text-lg font-extrabold leading-snug">{opsi.judul}</h2>
          {opsi.isi && <p id="konfirmasi-isi" className="mt-1 text-sm text-teks-2">{opsi.isi}</p>}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button type="button" autoFocus onClick={() => selesai(false)} className={kelasTombol({ varian: "kedua", ukuran: "sm" })}>{opsi.batal ?? "Batal"}</button>
            <button type="button" onClick={() => selesai(true)} className={kelasTombol({ varian: opsi.bahaya ? "bahaya" : "utama", ukuran: "sm" }) + (opsi.bahaya ? " !bg-bahaya !text-white !ring-0" : "")}>{opsi.aksi ?? "Ya"}</button>
          </div>
        </div>
      )}
    </dialog>
  );
}
