"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Chat } from "@/components/Chat";
import { Header } from "@/components/Nav";
import { Memuat } from "@/components/ui";
import { cariTugas } from "@/data/jalur-mentor";
import { konteksMentor } from "@/lib/konteks-mentor";
import { useJalur } from "@/lib/pakai-jalur";
import { periksaRencana, rencanaTerisi } from "@/lib/rencana";

export default function TanyaMentor({ kasus }: { kasus: Record<string, { judul: string; isi: string }> }) {
  const cari = useSearchParams();
  const { rencana, jalur, evaluasi, menu, profil, siap } = useJalur();
  if (!siap) return <main className="halaman-sempit"><Header judul="Tanya Mentor" kembali="/mentor" /><Memuat /></main>;

  const tugas = cariTugas(cari.get("tugas") ?? "");
  const slug = cari.get("kasus") ?? "";
  const k = Object.hasOwn(kasus, slug) ? kasus[slug] : undefined;
  const dariRencana = cari.get("dari") === "rencana";
  const adaRencana = !!rencana && rencanaTerisi(rencana);
  const topik = tugas ? `tugas "${tugas.t}"` : k ? `studi kasus "${k.judul}". ${k.isi}` : dariRencana && adaRencana ? "rencana usahanya sendiri" : undefined;

  const saran = tugas
    ? [`Bantu aku mengerjakan "${tugas.t}"`, "Aku harus mulai dari mana untuk tugas ini?", "Apa risikonya kalau tugas ini aku lewati?"]
    : k
      ? ["Apakah masalah di kasus ini bisa terjadi di usahaku?", "Apa yang harus aku ubah setelah membaca kasus ini?"]
      : adaRencana
        ? [...periksaRencana(rencana).slice(0, 2).map((p) => `${p.judul}. Apa yang harus aku lakukan?`), "Rencanaku sudah masuk akal belum?", "Apa langkahku minggu ini?"]
        : evaluasi
          ? ["Apa yang harus aku perbaiki minggu ini?", "Menu mana yang sebaiknya aku dahulukan?", "Kapan aku boleh menambah menu baru?"]
          : ["Aku punya modal Rp300 ribu, sebaiknya jualan apa?", "Bagaimana cara mendapat 10 pembeli pertama?", "Cara membuat sistem PO lewat WhatsApp?"];
  const sapaan = tugas ? `Kita bahas tugas "${tugas.t}". Bagian mana yang membuatmu ragu?`
    : k ? `Kita bahas "${k.judul}". Mau dihubungkan ke usahamu, atau ada yang belum jelas?`
    : adaRencana ? `Aku sudah melihat rencana ${rencana.menu}. Mau bahas yang mana dulu?`
    : "Ceritakan mau jualan apa, uang modalnya berapa, dan jualannya di mana. Dari situ kita hitung bersama.";

  return (
    <main className="halaman-sempit">
      <Header judul="Tanya Mentor" kembali="/mentor" />
      <p className="-mt-1 mb-3 text-caption text-teks-3">
        Dijawab AI dan bisa keliru, jadi periksa lagi angkanya. Mentor membaca rencana usaha, menu, dan ringkasan jualanmu.
        {!adaRencana && <> Isi <Link href="/rencana" className="font-bold text-brand-700 underline">Rencana Usaha</Link> supaya jawabannya memakai angkamu.</>}
      </p>
      <Chat mode="mentor" ekstra={{ konteks: konteksMentor({ namaUsaha: profil?.nama_usaha, kota: profil?.kota, rencana, jalur, evaluasi, menu, topik }) }} sapaan={sapaan} saran={saran} />
    </main>
  );
}
