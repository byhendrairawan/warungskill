"use client";
import { useKonfirmasi } from "@/components/Umpan";
// Admin (khusus pemilik app): kelola pembeli & lisensi.
import { useCallback, useEffect, useState } from "react";
import { Copy, MessageCircle, Plus, RotateCcw, Search, ShieldOff, ShieldCheck, Users } from "lucide-react";
import { Header } from "@/components/Nav";
import { salinTeks } from "@/lib/salin";
import { GagalMuat, Memuat } from "@/components/ui";
import { useLisensi } from "@/components/GerbangLisensi";
import { db } from "@/lib/db";
import { pesanAktivasi } from "@/lib/lisensi";

type Baris = {
  id: number; email: string; status: "aktif" | "dicabut"; sumber: string; order_id: string | null;
  nama: string | null; whatsapp: string | null; catatan: string | null; dibuat: string; perangkat: number; sudahMasuk: boolean;
};

async function panggil(metode: "GET" | "POST", isi?: Record<string, unknown>, cari = "") {
  const { data } = await (await db()).auth.getSession();
  const r = await fetch(`/api/admin/lisensi${metode === "GET" ? `?cari=${encodeURIComponent(cari)}` : ""}`, {
    method: metode,
    headers: { authorization: `Bearer ${data.session?.access_token ?? ""}`, "content-type": "application/json" },
    body: isi ? JSON.stringify(isi) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? "Gagal");
  return j;
}

export default function Admin() {
  const konfirmasi = useKonfirmasi();
  const { admin, status } = useLisensi();
  const [daftar, setDaftar] = useState<Baris[] | null>(null);
  const [total, setTotal] = useState(0);
  const [galat, setGalat] = useState("");
  const [cari, setCari] = useState("");
  const [f, setF] = useState({ email: "", nama: "", whatsapp: "", catatan: "" });
  const [pesan, setPesan] = useState("");
  const [proses, setProses] = useState<string | null>(null);

  const muat = useCallback(async (q = "") => {
    setGalat("");
    try {
      const j = await panggil("GET", undefined, q);
      setDaftar(j.data);
      setTotal(j.total);
    } catch (e) {
      setGalat((e as Error).message);
    }
  }, []);
  useEffect(() => {
    if (admin) muat();
  }, [admin, muat]);

  if (status === "memuat") return <Memuat />;
  if (!admin) return <main><Header judul="Admin" kembali="/akun" /><p className="kartu p-5 text-sm">Halaman ini khusus admin.</p></main>;

  const aksi = async (b: Baris, jenis: "cabut" | "aktifkan" | "reset_perangkat") => {
    if (jenis === "cabut" && !(await konfirmasi({ judul: `Cabut akses ${b.email}?`, isi: "Pembeli tidak bisa membuka app lagi.", aksi: "Cabut akses", bahaya: true }))) return;
    setProses(b.email + jenis);
    try {
      await panggil("POST", { aksi: jenis, email: b.email });
      setPesan(jenis === "reset_perangkat" ? `Perangkat ${b.email} direset.` : `Akses ${b.email} ${jenis === "cabut" ? "dicabut" : "diaktifkan"}.`);
      await muat(cari);
    } catch (e) {
      setPesan((e as Error).message);
    }
    setProses(null);
  };

  const kirimLink = async (b: { email: string; nama: string | null; whatsapp: string | null }, cara: "wa" | "salin") => {
    setProses(b.email + cara);
    // Buka jendela WA lebih dulu (di HP, jendela yang dibuka setelah menunggu sering diblokir)
    const jendela = cara === "wa" && b.whatsapp ? window.open("about:blank", "_blank") : null;
    try {
      const { link } = await panggil("POST", { aksi: "link", email: b.email });
      const teks = pesanAktivasi(b.nama, link);
      if (jendela) jendela.location.href = `https://wa.me/${b.whatsapp}?text=${encodeURIComponent(teks)}`;
      else {
        if (!(await salinTeks(teks))) throw new Error("Tidak bisa menyalin otomatis di browser ini. Pakai tombol WA atau buka lewat Chrome.");
        setPesan(`Pesan + link untuk ${b.email} sudah disalin. Tempel di WA/email pembeli.`);
      }
    } catch (e) {
      jendela?.close();
      setPesan((e as Error).message);
    }
    setProses(null);
  };

  const tambah = async (e: React.FormEvent) => {
    e.preventDefault();
    setProses("tambah");
    setPesan("");
    try {
      await panggil("POST", { aksi: "simpan", ...f });
      setPesan(`Lisensi untuk ${f.email} aktif. Sekarang kirim link aktivasinya.`);
      const baru = { email: f.email.trim().toLowerCase(), nama: f.nama || null, whatsapp: f.whatsapp || null };
      setF({ email: "", nama: "", whatsapp: "", catatan: "" });
      await muat(cari);
      setCari(baru.email);
      await muat(baru.email);
    } catch (err) {
      setPesan((err as Error).message);
    }
    setProses(null);
  };

  return (
    <main>
      <Header judul="Admin pembeli" kembali="/akun" />
      <div className="mb-4 flex items-center gap-3 rounded-2xl bg-brand-900 p-4 text-white">
        <Users size={26} />
        <div><p className="text-2xl font-extrabold">{total}</p><p className="text-xs text-white/80">lisensi aktif</p></div>
      </div>

      <form onSubmit={tambah} className="kartu space-y-3 p-4">
        <h2 className="flex items-center gap-2 font-extrabold"><Plus size={18} /> Tambah pembeli manual</h2>
        <p className="text-xs text-teks-2">Untuk pembeli yang bayar lewat transfer/WA. Pembelian lewat checkout otomatis masuk sendiri.</p>
        <div>
          <label htmlFor="adm-email" className="label">Email pembeli</label>
          <input id="adm-email" type="email" required className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoCapitalize="none" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="adm-nama" className="label">Nama</label>
            <input id="adm-nama" className="input" maxLength={120} value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} />
          </div>
          <div>
            <label htmlFor="adm-wa" className="label">No. WA</label>
            <input id="adm-wa" inputMode="tel" className="input" placeholder="08123456789" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          </div>
        </div>
        <div>
          <label htmlFor="adm-cat" className="label">Catatan (opsional)</label>
          <input id="adm-cat" className="input" maxLength={500} placeholder="mis. transfer BCA 6 Des" value={f.catatan} onChange={(e) => setF({ ...f, catatan: e.target.value })} />
        </div>
        <button className="tombol w-full" disabled={proses === "tambah"}>{proses === "tambah" ? "Menyimpan..." : "Aktifkan lisensi"}</button>
      </form>

      {pesan && <p role="status" className="mt-3 rounded-2xl bg-brand-50 px-3 py-2 text-sm font-semibold">{pesan}</p>}

      <form onSubmit={(e) => { e.preventDefault(); muat(cari); }} className="mt-4 flex gap-2">
        <label htmlFor="adm-cari" className="sr-only">Cari pembeli</label>
        <input id="adm-cari" className="input flex-1" placeholder="Cari email, nama, WA, no. order" value={cari} onChange={(e) => setCari(e.target.value)} />
        <button className="tombol-2 px-4" aria-label="Cari"><Search size={18} /></button>
      </form>

      {galat ? <div className="mt-3"><GagalMuat pesan={galat} onUlang={() => muat(cari)} /></div> : !daftar ? <Memuat /> : (
        <ul className="mt-3 space-y-2">
          {daftar.length === 0 && <li className="kartu p-4 text-sm text-teks-2">Belum ada pembeli.</li>}
          {daftar.map((b) => (
            <li key={b.id} className="kartu p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{b.nama || b.email}</p>
                  {b.nama && <p className="truncate text-sm text-teks-2">{b.email}</p>}
                  <p className="mt-1 text-xs text-teks-3">
                    {b.sumber === "webhook" ? "Checkout" : b.sumber === "lama" ? "Akun lama" : "Manual"}
                    {b.order_id ? ` · ${b.order_id}` : ""} · {new Date(b.dibuat).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                    {" · "}{b.sudahMasuk ? `${b.perangkat} perangkat` : "belum pernah masuk"}
                  </p>
                  {b.catatan && <p className="mt-1 text-xs text-teks-2">{b.catatan}</p>}
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${b.status === "aktif" ? "bg-untung-50 text-untung" : "bg-bahaya-50 text-bahaya"}`}>{b.status === "aktif" ? "Aktif" : "Dicabut"}</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {b.status === "aktif" && (
                  <>
                    {b.whatsapp && (
                      <button onClick={() => kirimLink(b, "wa")} disabled={!!proses} className="tombol min-h-11 px-3 text-sm"><MessageCircle size={16} /> Kirim link via WA</button>
                    )}
                    <button onClick={() => kirimLink(b, "salin")} disabled={!!proses} className="tombol-2 min-h-11 px-3 text-sm"><Copy size={16} /> Salin link</button>
                    {b.perangkat > 0 && (
                      <button onClick={() => aksi(b, "reset_perangkat")} disabled={!!proses} className="tombol-2 min-h-11 px-3 text-sm"><RotateCcw size={16} /> Reset perangkat</button>
                    )}
                    <button onClick={() => aksi(b, "cabut")} disabled={!!proses} className="tombol-2 min-h-11 px-3 text-sm text-bahaya"><ShieldOff size={16} /> Cabut</button>
                  </>
                )}
                {b.status === "dicabut" && (
                  <button onClick={() => aksi(b, "aktifkan")} disabled={!!proses} className="tombol-2 min-h-11 px-3 text-sm"><ShieldCheck size={16} /> Aktifkan lagi</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
