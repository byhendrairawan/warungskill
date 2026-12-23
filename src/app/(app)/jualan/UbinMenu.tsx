import { Minus } from "lucide-react";
import { AngkaMuat } from "@/components/AngkaMuat";
import { angka, rupiah } from "@/lib/hitung";
import { useFotoGagal } from "@/lib/foto-gagal";
import type { Menu } from "@/lib/menu";
import { hurufDepan } from "@/lib/nama";

/** Ubin menu di kasir: gambar besar supaya cepat dikenali, satu ketukan menambah satu porsi */
export function UbinMenu({ m, n, terjual, ubah }: { m: Menu; n: number; terjual: number; ubah: (d: number) => void }) {
  const foto = useFotoGagal(m.foto_url);
  const emoji = m.emoji && m.emoji !== "🍽️" ? m.emoji : null;
  return (
    <li className="relative">
      <button type="button" onClick={() => ubah(1)} aria-label={`Tambah ${m.nama}, ${rupiah(m.harga)}${n ? `, sudah ${n}` : ""}`} className={`kartu flex h-full w-full flex-col overflow-hidden text-left transition active:scale-[.97] ${n ? "ring-2 ring-brand-600" : ""}`}>
        {m.foto_url && !foto.gagal ? (
          <img {...foto.props} src={m.foto_url} alt="" loading="lazy" decoding="async" className="aspect-[3/2] w-full bg-kertas object-cover" />
        ) : (
          <span aria-hidden className="grid aspect-[3/2] w-full place-items-center bg-brand-100 text-4xl font-extrabold text-brand-700">{emoji ?? hurufDepan(m.nama)}</span>
        )}
        <span className="flex w-full flex-1 flex-col p-3 pt-2.5">
          <span className="line-clamp-2 text-sm leading-tight font-bold">{m.nama}</span>
          <span className="mt-auto w-full pt-1 font-extrabold text-brand-700"><AngkaMuat teks={rupiah(m.harga)} maks={1} /></span>
          <span className="text-caption text-teks-2">{terjual > 0 ? `Terjual ${angka(terjual)}` : "Belum terjual"}</span>
        </span>
      </button>
      {n > 0 && (
        <span className="absolute top-2 right-2 flex items-center gap-1">
          <button type="button" aria-label={`Kurangi ${m.nama}`} onClick={() => ubah(-1)} className="grid size-11 place-items-center rounded-full bg-white text-tinta ring-1 ring-garis active:scale-90"><Minus size={16} /></button>
          <span aria-hidden className="grid h-11 min-w-11 place-items-center rounded-full bg-brand-600 px-2 text-base font-extrabold text-white">{n}</span>
        </span>
      )}
    </li>
  );
}
