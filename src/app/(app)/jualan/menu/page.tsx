"use client";
import { useKonfirmasi, useToast } from "@/components/Umpan";
import { AksiJudul, Kolom, Kosong, Kotak, RupiahInput, Tombol } from "@/components/dasar";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { FotoMenu, GagalMuat, Memuat, PerluMasuk } from "@/components/ui";
import { ambil, db } from "@/lib/db";
import { BATAS } from "@/lib/batas";
import { pesanGalat } from "@/lib/galat";
import { rupiah } from "@/lib/hitung";
import type { Menu } from "@/lib/menu";
import { Plus, Trash2, ImagePlus, Pencil } from "lucide-react";
import { IkonPapanMenu } from "@/components/ikon";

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
  const toast = useToast();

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
      // Bentuk fungsi: nama/harga yang diketik selama mengunggah tidak boleh tertimpa
      const foto_url = sb.storage.from("foto-menu").getPublicUrl(path).data.publicUrl;
      setF((x) => ({ ...x, foto_url }));
    } catch (e) {
      setErr(pesanGalat(e, "Gagal unggah foto"));
    } finally {
      setProses(false);
    }
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setProses(true);
    if (!f.nama.trim()) { setProses(false); return setErr("Isi nama menu dulu."); }
    if (!(f.harga > 0)) { setProses(false); return setErr("Isi harga jual dulu."); }
    if (f.modal < 0) { setProses(false); return setErr("Modal tidak boleh minus."); }
    const row = { nama: f.nama.trim().slice(0, BATAS.menu.nama), harga: f.harga, modal: f.modal, deskripsi: (f.deskripsi ?? "").slice(0, BATAS.menu.deskripsi), emoji: (f.emoji ?? "").slice(0, 8), foto_url: f.foto_url, tampil_toko: f.tampil_toko };
    try {
      const sb = await db();
      const { error } = awal.id ? await sb.from("menu").update(row).eq("id", awal.id) : await sb.from("menu").insert(row);
      if (error) throw error;
      toast(awal.id ? `${row.nama} diperbarui` : `${row.nama} ditambahkan ke menu`, { jenis: "sukses" });
      onSelesai();
    } catch (e) {
      setErr(pesanGalat(e));
    } finally {
      setProses(false);
    }
  };

  const untung = f.harga - f.modal;
  return (
    <form onSubmit={simpan} className="kartu space-y-3 p-4 ring-2 ring-brand-200">
      <p className="text-base font-extrabold">{awal.id ? `Ubah ${awal.nama}` : "Menu baru"}</p>
      <div className="flex gap-3">
        <label className="flex size-20 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl bg-kertas text-teks-3 ring-1 ring-garis">
          {f.foto_url ? <img src={f.foto_url} alt="Foto menu, ketuk untuk ganti" className="size-full object-cover" /> : <><ImagePlus size={22} aria-hidden /><span className="text-caption font-semibold">{proses ? "Mengunggah" : "Foto"}</span></>}
          <input type="file" accept="image/*" className="sr-only" aria-label="Pilih foto menu" onChange={(e) => { const b = e.target.files?.[0]; e.target.value = ""; if (b) unggah(b); }} />
        </label>
        <div className="flex-1 space-y-2">
          <Kolom label="Nama menu"><input className="input" placeholder="mis. Risol Mayo" maxLength={BATAS.menu.nama} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} required /></Kolom>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Kolom label="Harga jual"><RupiahInput value={f.harga} onChange={(n) => setF({ ...f, harga: n })} /></Kolom>
        <Kolom label="Modal per porsi"><RupiahInput value={f.modal} onChange={(n) => setF({ ...f, modal: n })} /></Kolom>
      </div>
      {f.harga > 0 && (
        <p className={`rounded-2xl px-3 py-2 text-sm font-semibold ${untung < 0 ? "bg-bahaya-50 text-bahaya" : "bg-untung-50 text-untung"}`}>
          {untung < 0 ? `Rugi ${rupiah(-untung)} per porsi. Harga jual di bawah modal.` : `Untung ${rupiah(untung)} per porsi (${Math.round((untung / f.harga) * 100)}% dari harga jual)`}
        </p>
      )}
      <Kolom label="Deskripsi untuk toko online (opsional)"><textarea className="input" rows={2} placeholder="mis. Isi mayo, sosis, telur. Digoreng saat dipesan." maxLength={BATAS.menu.deskripsi} value={f.deskripsi ?? ""} onChange={(e) => setF({ ...f, deskripsi: e.target.value })} /></Kolom>
      <Kolom label="Emoji (opsional, tampil bila belum ada foto)"><input className="input" placeholder="🍢" value={f.emoji ?? ""} onChange={(e) => setF({ ...f, emoji: e.target.value })} maxLength={4} /></Kolom>
      <label className="flex min-h-11 items-center gap-2.5 text-sm"><input type="checkbox" className="size-5 accent-brand-600" checked={f.tampil_toko} onChange={(e) => setF({ ...f, tampil_toko: e.target.checked })} />Tampilkan di toko online</label>
      {err && <Kotak nada="bahaya">{err}</Kotak>}
      <div className="grid grid-cols-2 gap-3">
        <Tombol varian="kedua" onClick={onBatal}>Batal</Tombol>
        <Tombol type="submit" memuat={proses}>Simpan</Tombol>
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

  if (siap && !user) return <main><Header judul="Menu Jualan" kembali="/jualan" /><PerluMasuk pesan="Masuk untuk mengatur menu jualan" ikon={IkonPapanMenu} manfaat={["Simpan menu beserta harga dan modalnya", "Dipakai otomatis saat catat jualan & di toko online"]} /></main>;
  if (galat && !menu) return <main><Header judul="Menu Jualan" kembali="/jualan" /><GagalMuat pesan={galat} onUlang={muat} /></main>;
  if (!menu) return <main><Header judul="Menu Jualan" kembali="/jualan" /><Memuat /></main>;

  return (
    <main>
      <Header judul="Menu Jualan" kembali="/jualan" kanan={edit === null && <AksiJudul utama ikon={Plus} onClick={() => setEdit("baru")}>Tambah</AksiJudul>} />
      {edit === "baru" && <div className="mb-3"><Form awal={{}} onBatal={() => setEdit(null)} onSelesai={() => { setEdit(null); muat(); }} /></div>}
      {galat && <div className="mb-3"><Kotak nada="bahaya">{galat}</Kotak></div>}
      <ul className="space-y-2">
        {menu.map((m) =>
          edit === m.id ? (
            <li key={m.id}><Form awal={m} onBatal={() => setEdit(null)} onSelesai={() => { setEdit(null); muat(); }} /></li>
          ) : (
            <li key={m.id} className="kartu flex items-center gap-3 p-3">
              <FotoMenu m={m} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{m.nama}</p>
                <p className="text-caption text-teks-2">Jual {rupiah(m.harga)} · modal {rupiah(m.modal)}</p>
                <p className={`text-caption font-semibold ${m.harga - m.modal < 0 ? "text-bahaya" : "text-untung"}`}>{m.harga - m.modal < 0 ? "Rugi" : "Untung"} {rupiah(Math.abs(m.harga - m.modal))}/porsi{m.tampil_toko ? "" : <span className="font-normal text-teks-3"> · tidak tampil di toko</span>}</p>
              </div>
              <button aria-label={`Ubah ${m.nama}`} className="grid size-11 place-items-center rounded-full text-teks-2 active:bg-kertas" onClick={() => setEdit(m.id)}><Pencil size={18} /></button>
              <button aria-label={`Hapus ${m.nama}`} className="grid size-11 place-items-center rounded-full text-teks-3 hover:text-bahaya active:bg-kertas" onClick={() => hapus(m)}><Trash2 size={18} /></button>
            </li>
          ),
        )}
      </ul>
      {menu.length === 0 && edit === null && <Kosong ikon={IkonPapanMenu} judul="Belum ada menu" teks={<>Tambahkan menu dan harganya, atau buka resep lalu pilih &quot;Jadikan menu jualan&quot;.</>} aksi={<Tombol ikon={Plus} onClick={() => setEdit("baru")}>Tambah menu</Tombol>} />}
    </main>
  );
}
