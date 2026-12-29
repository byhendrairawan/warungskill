"use client";
import { useKonfirmasi, useToast } from "@/components/Umpan";
import { AksiJudul, Kolom, Kosong, Kotak, RupiahInput, Tombol } from "@/components/dasar";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Header } from "@/components/Nav";
import { FotoMenu, GagalMuat, Memuat, PerluMasuk } from "@/components/ui";
import { idBaru } from "@/lib/antrean";
import { ambil, db } from "@/lib/db";
import { BATAS } from "@/lib/batas";
import { pesanGalat } from "@/lib/galat";
import { angka, rupiah } from "@/lib/hitung";
import type { Menu } from "@/lib/menu";
import { geser, urutanBaru, urutanBerubah } from "@/lib/urutan-menu";
import { ArrowUpDown, ChevronDown, ChevronRight, ChevronUp, ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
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

function Form({ awal, onSelesai, onBatal, onHapus }: { awal: Partial<Menu>; onSelesai: () => void; onBatal: () => void; onHapus?: () => void }) {
  const { user } = useAuth();
  const [idCalon] = useState(idBaru); // tetap sama saat dicoba ulang, jadi menu tidak tersimpan dua kali
  const [f, setF] = useState({ ...KOSONG, ...awal });
  const [proses, setProses] = useState(false);
  const [unggahan, setUnggahan] = useState(false);
  const [err, setErr] = useState("");
  const toast = useToast();

  const unggah = async (file: File) => {
    if (!user) return;
    if (!file.type.startsWith("image/")) return setErr("File harus berupa foto.");
    setErr("");
    setUnggahan(true);
    let blob: Blob;
    try {
      blob = await kecilkanFoto(file);
    } catch {
      setUnggahan(false);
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
      setUnggahan(false);
    }
  };

  const simpan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (proses || unggahan) return;
    setErr("");
    setProses(true);
    if (!f.nama.trim()) { setProses(false); return setErr("Isi nama menu dulu."); }
    if (!(f.harga > 0)) { setProses(false); return setErr("Isi harga jual dulu."); }
    if (f.modal < 0) { setProses(false); return setErr("Modal tidak boleh minus."); }
    const row = { nama: f.nama.trim().slice(0, BATAS.menu.nama), harga: f.harga, modal: f.modal, deskripsi: (f.deskripsi ?? "").slice(0, BATAS.menu.deskripsi), emoji: (f.emoji ?? "").slice(0, 8), foto_url: f.foto_url, tampil_toko: f.tampil_toko };
    try {
      const sb = await db();
      const { error } = awal.id ? await sb.from("menu").update(row).eq("id", awal.id) : await sb.from("menu").upsert({ ...row, id: idCalon, ...(awal.urutan ? { urutan: awal.urutan } : {}) });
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
          {unggahan ? <><Loader2 size={22} aria-hidden className="animate-spin" /><span role="status" className="text-caption font-semibold">Mengunggah</span></> : f.foto_url ? <img src={f.foto_url} alt="Foto menu, ketuk untuk ganti" className="size-full object-cover" /> : <><ImagePlus size={22} aria-hidden /><span className="text-caption font-semibold">Foto</span></>}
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
        <Tombol type="submit" memuat={proses} disabled={unggahan}>{unggahan ? "Menunggu foto" : "Simpan"}</Tombol>
      </div>
      {onHapus && <Tombol varian="bahaya" ukuran="sm" penuh ikon={Trash2} onClick={onHapus}>Hapus menu ini</Tombol>}
    </form>
  );
}

export default function KelolaMenu() {
  const konfirmasi = useKonfirmasi();
  const { user, siap } = useAuth();
  const [menu, setMenu] = useState<Menu[] | null>(null);
  const [edit, setEdit] = useState<string | null>(null);
  const [galat, setGalat] = useState("");
  const toast = useToast();
  // Salinan selama mengatur urutan; null = tidak sedang mengatur
  const [atur, setAtur] = useState<Menu[] | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const simpanUrutan = async () => {
    if (!atur) return;
    const ubah = urutanBerubah(atur);
    if (menu && atur.every((m, i) => m.id === menu[i]?.id)) return setAtur(null);
    setMenyimpan(true);
    try {
      const sb = await db();
      for (let i = 0; i < ubah.length; i += 8) {
        const hasil = await Promise.all(ubah.slice(i, i + 8).map((x) => sb.from("menu").update({ urutan: x.urutan }).eq("id", x.id)));
        const gagal = hasil.find((h) => h.error);
        if (gagal) throw gagal.error;
      }
      setMenu(atur.map((m, i) => ({ ...m, urutan: i + 1 })));
      setAtur(null);
      toast("Urutan menu tersimpan");
    } catch (e) {
      toast(pesanGalat(e, "Gagal menyimpan urutan"), { jenis: "galat" });
    } finally {
      setMenyimpan(false);
    }
  };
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
      setEdit(null);
      toast(`${m.nama} dihapus dari menu`);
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
      <Header judul="Menu Jualan" kembali="/jualan" kanan={edit === null && !atur && <AksiJudul utama ikon={Plus} onClick={() => setEdit("baru")}>Tambah</AksiJudul>} />
      {edit === "baru" && <div className="mb-3 lg:max-w-xl"><Form awal={{ urutan: urutanBaru(menu) }} onBatal={() => setEdit(null)} onSelesai={() => { setEdit(null); muat(); }} /></div>}
      {galat && <div className="mb-3"><Kotak nada="bahaya">{galat}</Kotak></div>}
      {atur ? (
        <div className="sticky top-[64px] z-10 mb-3 flex lg:max-w-2xl items-center gap-2 rounded-2xl bg-white p-2 pl-4 shadow-angkat">
          <p className="min-w-0 flex-1 text-sm font-semibold">Menu paling atas tampil pertama di kasir</p>
          <Tombol ukuran="sm" varian="hantu" disabled={menyimpan} onClick={() => setAtur(null)}>Batal</Tombol>
          <Tombol ukuran="sm" memuat={menyimpan} onClick={simpanUrutan}>Simpan</Tombol>
        </div>
      ) : (
        menu.length > 1 && edit === null && (
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-sm text-teks-2">{angka(menu.length)} menu. Ketuk untuk mengubah.</p>
            <button type="button" onClick={() => setAtur(menu)} className="-mr-2 flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-brand-700 active:bg-brand-50"><ArrowUpDown size={16} aria-hidden />Atur urutan</button>
          </div>
        )
      )}
      {atur ? (
        <ul className="space-y-2 lg:max-w-2xl">
          {atur.map((m, i) => (
            <li key={m.id} className="kartu flex items-center gap-2 p-3">
              <span className="w-6 shrink-0 text-center text-sm font-bold text-teks-3">{i + 1}</span>
              <span className="line-clamp-2 min-w-0 flex-1 font-semibold leading-snug">{m.nama}</span>
              <button type="button" aria-label={`Naikkan ${m.nama}`} disabled={i === 0 || menyimpan} onClick={() => setAtur(geser(atur, i, -1))} className="grid size-11 shrink-0 place-items-center rounded-full bg-kertas active:scale-90 disabled:opacity-30"><ChevronUp size={20} /></button>
              <button type="button" aria-label={`Turunkan ${m.nama}`} disabled={i === atur.length - 1 || menyimpan} onClick={() => setAtur(geser(atur, i, 1))} className="grid size-11 shrink-0 place-items-center rounded-full bg-kertas active:scale-90 disabled:opacity-30"><ChevronDown size={20} /></button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-1 items-start gap-2 lg:grid-cols-2 lg:gap-3 2xl:grid-cols-3">
          {menu.map((m) => {
            const untung = m.harga - m.modal;
            return edit === m.id ? (
              <li key={m.id}><Form awal={m} onBatal={() => setEdit(null)} onSelesai={() => { setEdit(null); muat(); }} onHapus={() => hapus(m)} /></li>
            ) : (
              <li key={m.id}>
                <button type="button" aria-label={`Ubah ${m.nama}`} onClick={() => setEdit(m.id)} className="kartu kartu-tekan flex w-full items-center gap-3 p-3 text-left">
                  <FotoMenu m={m} />
                  <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="min-w-0 grow basis-20">
                      <span className="line-clamp-2 font-semibold leading-snug [overflow-wrap:anywhere]">{m.nama}</span>
                      <span className="block text-caption text-teks-2">Modal {rupiah(m.modal)}{m.tampil_toko ? "" : ", tidak tampil di toko"}</span>
                    </span>
                    <span className="ml-auto shrink-0 text-right">
                      <span className="block font-extrabold tabular-nums">{rupiah(m.harga)}</span>
                      <span className={`block text-caption font-semibold tabular-nums ${untung < 0 ? "text-bahaya" : "text-untung"}`}>{untung < 0 ? "Rugi" : "Untung"} {rupiah(Math.abs(untung))}</span>
                    </span>
                  </span>
                  <ChevronRight size={18} aria-hidden className="shrink-0 text-teks-3" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {menu.length === 0 && edit === null && <Kosong ikon={IkonPapanMenu} judul="Belum ada menu" teks={<>Tambahkan menu dan harganya, atau buka resep lalu pilih &quot;Jadikan menu jualan&quot;.</>} aksi={<Tombol ikon={Plus} onClick={() => setEdit("baru")}>Tambah menu</Tombol>} />}
    </main>
  );
}
