"use client";
import { Header } from "@/components/Nav";
import { Chat } from "@/components/Chat";
import { useAuth } from "@/components/AuthProvider";

export default function Mentor() {
  const { profil } = useAuth();
  const konteks = [profil?.nama_usaha && `Nama usaha: ${profil.nama_usaha}`, profil?.kota && `Kota: ${profil.kota}`].filter(Boolean).join(". ");
  return (
    <main className="halaman-sempit">
      <Header judul="Mentor Bisnis Kuliner" kembali="/alat" />
      <Chat
        mode="mentor"
        ekstra={{ konteks }}
        sapaan="Halo! Aku mentor bisnis kuliner WarungSkill. Ceritakan usahamu atau tanya apa saja soal jualan makanan dari rumah."
        saran={[
          "Aku punya modal Rp300 ribu, sebaiknya jualan apa?",
          "Gimana cara dapat 10 pembeli pertama?",
          "Cara bikin sistem PO lewat WhatsApp?",
          "Jualan sepi, apa yang harus aku perbaiki?",
        ]}
      />
    </main>
  );
}
