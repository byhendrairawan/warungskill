"use client";
import { useKonfirmasi } from "@/components/Umpan";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { FotoMenu, GagalMuat, Memuat, NumInput, PerluMasuk } from "@/components/ui";
import { ambil, db } from "@/lib/db";
import { BATAS } from "@/lib/batas";
import { pesanGalat } from "@/lib/galat";
import { rupiah } from "@/lib/hitung";
import type { Menu } from "@/lib/menu";
import { Plus, Trash2, ImagePlus, Pencil, Wallet } from "lucide-react";

/** Perkecil foto ke maks 1080px & JPEG agar hemat kuota dan cepat dibuka pembeli */
async function kecilkanFoto(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const skala = Math.min(1, 1080 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * skala);
  c.height = Math.round(bmp.height * skala);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("gagal"))), "image/jpeg", 0.82));
}

const KOSONG = { nama: "", harga: 0, modal: 0, deskripsi: "", emoji: "", foto_url: null as string | null, tampil_toko: true };

function Form({ awal, onSelesai, onBatal }: { awal: Partial<Menu>; onSelesai: () => void; onBatal: () => void }) {
  const { user } = useAuth();
  const [f, setF] = useState({ ...KOSONG, ...awal });
  const [proses, setProses] = useState(false);
  const [err, setErr] = useState("");

  const unggah = async (file: File) => {
    if (!user) return;
    if (!file.type.startsWith("image/")) return setErr("File harus berupa foto.");
    setErr("");
    setProses(true);
    let blob: Blob;
    try {
      blob = await kecilkanFoto(file);
    } catch {
      setProses(false);
      return setErr("Foto tidak bisa dibaca. Coba foto lain (JPG/PNG).");
    }
    const path = `${user.id}/${Date.now()}.jpg`;
    try {
      const sb = await db();
      const { error } = await sb.storage.from("foto-menu").upload(path, blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw error;
      setF({ ...f, foto_url: sb.storage.from("foto-menu").getPublicUrl(path).data.publicUrl });
    } catch (e) {
      setErr(pesanGalat(e, "Gagal unggah foto"));
    } finally {
      setProses(false);
    }
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setProses(true);
    if (f.harga < 0 || f.modal < 0) { setProses(false); return setErr("Harga tidak boleh minus."); }
    const row = { nama: f.nama.trim().slice(0, BATAS.menu.nama), harga: f.harga, modal: f.modal, deskripsi: (f.deskripsi ?? "").slice(0, BATAS.menu.deskripsi), emoji: (f.emoji ?? "").slice(0, 8), foto_url: f.foto_url, tampil_toko: f.tampil_toko };
    try {
      const sb = await db();
      const { error } = awal.id ? await sb.from("menu").update(row).eq("id", awal.id) : await sb.from("menu").insert(row);
      if (error) throw error;
      onSelesai();
    } catch (e) {
      setErr(pesanGalat(e));
    } finally {
      setProses(false);
    }
  };

  return (
    <form onSubmit={simpan} className="kartu space-y-3 p-4 ring-2 ring-brand-200">
      <div className="flex gap-3">
        <label className="grid size-20 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-2xl bg-black/5 text-teks-3">
          {f.foto_url ? <img src={f.foto_url} alt="" className="size-full object-cover" /> : <ImagePlus />}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && unggah(e.target.files[0])} />
        </label>
        <div className="flex-1 space-y-2">
          <input className="input" placeholder="Nama menu" maxLength={BATAS.menu.nama} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} required />
          <input className="input" placeholder="Emoji (opsional)" value={f.emoji ?? ""} onChange={(e) => setF({ ...f, emoji: e.target.value })} maxLength={4} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Harga jual</label><NumInput label="Harga jual" desimal={false} value={f.harga} onChange={(n) => setF({ ...f, harga: n })} required /></div>
        <div><label className="label">Modal (HPP)</label><NumInput label="Modal (HPP)" desimal={false} value={f.modal} onChange={(n) => setF({ ...f, modal: n })} /></div>
      </div>
      <textarea className="input" rows={2} placeholder="Deskripsi singkat untuk toko online" maxLength={BATAS.menu.deskripsi} value={f.deskripsi ?? ""} onChange={(e) => setF({ ...f, deskripsi: e.target.value })} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-brand-600" checked={f.tampil_toko} onChange={(e) => setF({ ...f, tampil_toko: e.target.checked })} />Tampilkan di toko online</label>
      {err && <p className="text-sm text-cabai-500">{err}</p>}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className="tombol-2" onClick={onBatal}>Batal</button>
        <button className="tombol" disabled={proses}>{proses ? "Sebentar..." : "Simpan"}</button>
      </div>
    </form>
  );
}

export default function KelolaMenu() {
  const konfirmasi = useKonfirmasi();
  const { user, siap } = useAuth();
  const [menu, setMenu] = useState<Menu[] | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [galat, setGalat] = useState("");
  const muat = () => {
    setGalat("");
    ambil((sb) => sb.from("menu").select("*").order("urutan").order("created_at"))
      .then((data) => setMenu((data as Menu[]) ?? []))
      .catch((e) => setGalat(pesanGalat(e, "Gagal memuat menu")));
  };
  useEffect(() => { if (user) muat(); }, [user]);
  const hapus = async (m: Menu) => {
    if (!(await konfirmasi({ judul: `Hapus ${m.nama}?`, isi: "Catatan jualan yang sudah ada tetap tersimpan.", aksi: "Hapus", bahaya: true }))) return;
    try {
      const { error } = await (await db()).from("menu").delete().eq("id", m.id);
      if (error) throw error;
      muat();
    } catch (e) {
      setGalat(pesanGalat(e, "Gagal menghapus"));
    }
  };

  if (siap && !user) return <main><Header judul="Menu Jualan" kembali="/jualan" /><PerluMasuk pesan="Masuk untuk mengatur menu jualan" ikon={Wallet} manfaat={["Simpan menu beserta harga dan modalnya", "Dipakai otomatis saat catat jualan & di toko online"]} /></main>;
  if (galat && !menu) return <main><Header judul="Menu Jualan" kembali="/jualan" /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!menu) return <main><Header judul="Menu Jualan" kembali="/jualan" /><Memuat /></main>;

  return (
    <main>
      <Header judul="Menu Jualan" kembali="/jualan" kanan={edit === null && <button className="flex min-h-11 items-center gap-1 rounded-full bg-brand-600 px-4 text-sm font-bold text-white active:scale-95" onClick={() => setEdit("baru")}><Plus size={16} />Tambah</button>} />
      {edit === "baru" && <div className="mb-3"><Form awal={{}} onBatal={() => setEdit(null)} onSelesai={() => { setEdit(null); muat(); }} /></div>}
      {galat && <p role="alert" className="mb-3 rounded-xl bg-bahaya-50 px-3 py-2 text-sm text-bahaya ring-1 ring-bahaya/20">{galat}</p>}
      <ul className="space-y-2">
        {menu.map((m) =>
          edit === m.id ? (
            <li key={m.id}><Form awal={m} onBatal={() => setEdit(null)} onSelesai={() => { setEdit(null); muat(); }} /></li>
          ) : (
            <li key={m.id} className="kartu flex items-center gap-3 p-3">
              <FotoMenu m={m} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{m.nama}</p>
                <p className="text-xs text-teks-2">Jual {rupiah(m.harga)} · modal {rupiah(m.modal)}{m.tampil_toko ? "" : " · disembunyikan dari toko"}</p>
              </div>
              <button aria-label={`Ubah ${m.nama}`} className="grid size-11 place-items-center rounded-full text-teks-2 active:bg-kertas" onClick={() => setEdit(m.id)}><Pencil size={18} /></button>
              <button aria-label={`Hapus ${m.nama}`} className="grid size-11 place-items-center rounded-full text-teks-3 hover:text-cabai-600 active:bg-kertas" onClick={() => hapus(m)}><Trash2 size={18} /></button>
            </li>
          ),
        )}
      </ul>
      {menu.length === 0 && edit === null && <p className="kartu p-4 text-sm text-teks-2">Belum ada menu. Tekan Tambah, atau buka resep lalu pilih &quot;Jadikan menu jualan&quot;.</p>}
    </main>
  );
}
