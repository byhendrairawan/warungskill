// Kalender konten 30 hari: rencana posting harian untuk jualan makanan rumahan, tanpa AI.
// Momen musiman (hari besar, gajian, akhir pekan) otomatis disisipkan, lengkap dengan hitung mundur.

export type Momen = {
  k: string;
  nama: string;
  tanggal: string; // YYYY-MM-DD (hari H)
  /** Berapa hari sebelum hari H mulai dipromosikan */
  mulai: number;
  ide: string;
  produk: string; // jenis paket yang cocok
  perkiraan?: boolean;
};

// Sumber: SKB 3 Menteri No. 1205/2026, 3/2026, 2/2026 (libur nasional 2027). Awal Ramadan ditetapkan Kemenag (perkiraan).
export const MOMEN: Momen[] = [
  { k: "harbolnas-2026", nama: "Harbolnas 12.12", tanggal: "2026-12-12", mulai: 5, ide: "Promo kilat 12.12: harga spesial atau gratis ongkir terbatas.", produk: "paket hemat 12.12" },
  { k: "hari-ibu-2026", nama: "Hari Ibu", tanggal: "2026-12-22", mulai: 6, ide: "Kirim kue/hampers untuk ibu, lengkap dengan kartu ucapan.", produk: "kotak kue hadiah untuk ibu" },
  { k: "natal-2026", nama: "Natal", tanggal: "2026-12-25", mulai: 14, ide: "Hampers & kue kering Natal, buka PO lebih awal.", produk: "hampers kue Natal" },
  { k: "tahun-baru-2027", nama: "Tahun Baru 2027", tanggal: "2027-01-01", mulai: 7, ide: "Paket kumpul keluarga & camilan malam tahun baru.", produk: "paket kumpul malam tahun baru" },
  { k: "imlek-2027", nama: "Imlek", tanggal: "2027-02-06", mulai: 14, ide: "Kue keranjang, kue kering & hampers merah-emas.", produk: "hampers Imlek" },
  { k: "valentine-2027", nama: "Valentine", tanggal: "2027-02-14", mulai: 7, ide: "Cokelat, dessert box & paket berdua.", produk: "dessert box berdua" },
  { k: "ramadan-2027", nama: "Awal Ramadan", tanggal: "2027-02-09", mulai: 14, ide: "Buka PO takjil & menu sahur, umumkan jadwal jualan selama puasa.", produk: "paket takjil & sahur", perkiraan: true },
  { k: "lebaran-2027", nama: "Idul Fitri", tanggal: "2027-03-10", mulai: 30, ide: "Kue kering & hampers Lebaran: PO dibuka jauh hari, batas pesan H-7.", produk: "hampers & kue kering Lebaran" },
  { k: "iduladha-2027", nama: "Idul Adha", tanggal: "2027-05-17", mulai: 10, ide: "Bumbu & olahan daging kurban (sate, rendang, gulai) siap saji.", produk: "paket olahan daging kurban" },
  { k: "kemerdekaan-2027", nama: "HUT RI", tanggal: "2027-08-17", mulai: 10, ide: "Menu merah-putih & paket lomba 17-an untuk RT/kantor.", produk: "paket konsumsi 17-an" },
  { k: "natal-2027", nama: "Natal", tanggal: "2027-12-25", mulai: 14, ide: "Hampers & kue kering Natal, buka PO lebih awal.", produk: "hampers kue Natal" },
];

export type Pilar = "produk" | "proses" | "testimoni" | "promo" | "edukasi" | "interaksi" | "cerita";

export const PILAR: Record<Pilar, { nama: string; warna: string }> = {
  produk: { nama: "Pamer produk", warna: "#F97316" },
  proses: { nama: "Di balik dapur", warna: "#B45309" },
  testimoni: { nama: "Testimoni", warna: "#16A34A" },
  promo: { nama: "Promo / PO", warna: "#DC2626" },
  edukasi: { nama: "Tips & edukasi", warna: "#0EA5E9" },
  interaksi: { nama: "Ajak interaksi", warna: "#8B5CF6" },
  cerita: { nama: "Cerita usaha", warna: "#DB2777" },
};

export type HariKonten = {
  tanggal: string;
  hari: string;
  pilar: Pilar;
  format: string;
  judul: string;
  ide: string;
  caption: string;
  momen?: string;
};

const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const ke = (t: string) => {
  const [y, m, d] = t.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const str = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const selisihHari = (a: string, b: string) => Math.round((ke(b).getTime() - ke(a).getTime()) / 86_400_000);

/** Momen yang perlu dipromosikan dalam rentang tanggal (termasuk masa hitung mundurnya). */
export function momenDalam(awal: string, hari: number): Momen[] {
  const akhir = str(new Date(ke(awal).getTime() + (hari - 1) * 86_400_000));
  return MOMEN.filter((m) => {
    const mulai = str(new Date(ke(m.tanggal).getTime() - m.mulai * 86_400_000));
    return mulai <= akhir && m.tanggal >= awal;
  });
}

// Bank ide per pilar. {menu} diganti nama menu, {usaha} nama usaha.
const IDE: Record<Pilar, { format: string; judul: string; ide: string; caption: string }[]> = {
  produk: [
    { format: "Reels/TikTok 10 detik", judul: "Close-up gigitan pertama", ide: "Rekam {menu} dibelah/digigit dekat kamera, tunjukkan isi & teksturnya.", caption: "Lihat isinya dulu sebelum pesan 😋 {menu} dari {usaha}, dibuat fresh tiap hari. Pesan lewat WA ya!" },
    { format: "Foto feed", judul: "Foto andalan dengan cahaya jendela", ide: "Foto {menu} dekat jendela pagi hari, latar polos, dari atas & samping.", caption: "{menu} favorit pelanggan kami ✨ Mau coba? Klik link di bio atau chat WA." },
    { format: "Story WA", judul: "Stok hari ini", ide: "Foto {menu} yang baru matang + tulis jumlah stok yang tersisa.", caption: "Ready hari ini: {menu}! Stok terbatas, siapa cepat dia dapat 🔥" },
  ],
  proses: [
    { format: "Reels/TikTok 15 detik", judul: "Proses masak dipercepat", ide: "Rekam proses membuat {menu} dari bahan sampai matang, percepat jadi 15 detik.", caption: "Dari dapur kami ke tanganmu 👩‍🍳 Begini cara kami bikin {menu}, tanpa pengawet." },
    { format: "Story WA", judul: "Belanja bahan pagi ini", ide: "Foto bahan segar yang baru dibeli di pasar.", caption: "Bahan segar pagi ini untuk {menu} 🧺 Kualitas bahan = rasa yang bikin balik lagi." },
    { format: "Foto carousel", judul: "Bersih & higienis", ide: "Tunjukkan dapur rapi, sarung tangan, celemek, dan kemasan tertutup.", caption: "Kebersihan nomor satu ✅ Setiap {menu} dibuat di dapur yang bersih dan dikemas rapi." },
  ],
  testimoni: [
    { format: "Story WA", judul: "Screenshot chat pembeli", ide: "Tangkap layar pujian pembeli (sembunyikan nomor) lalu unggah.", caption: "Terima kasih reviewnya, Kak! 🥹 Kalian yang bikin {usaha} semangat masak tiap hari." },
    { format: "Reels/TikTok", judul: "Reaksi pembeli", ide: "Minta izin merekam reaksi pembeli saat mencicipi {menu}.", caption: "Reaksi jujur pertama kali coba {menu} 😆 Kamu tim yang mana?" },
  ],
  promo: [
    { format: "Foto feed + Story", judul: "Buka PO", ide: "Umumkan PO {menu}: batas pesan, tanggal kirim, cara bayar.", caption: "PO {menu} DIBUKA! 📣 Pesan paling lambat besok jam 20.00, dikirim lusa. Bayar QRIS/transfer. Chat WA sekarang!" },
    { format: "Story WA", judul: "Paket hemat", ide: "Tawarkan paket isi lebih banyak dengan harga lebih hemat.", caption: "Beli banyak lebih hemat! Paket {menu} cocok buat arisan, kantor, dan acara keluarga 🎉" },
  ],
  edukasi: [
    { format: "Foto carousel", judul: "Cara simpan & hangatkan", ide: "Jelaskan cara menyimpan {menu} dan cara menghangatkannya supaya tetap enak.", caption: "Biar {menu} tetap enak sampai besok: simpan di wadah tertutup dan hangatkan sebentar di teflon. Save dulu ya! 📌" },
    { format: "Reels/TikTok", judul: "Fakta bahan", ide: "Ceritakan bahan pilihan yang kamu pakai dan kenapa beda dari yang lain.", caption: "Kenapa {menu} kami beda? Karena bahannya dipilih sendiri tiap pagi 👌" },
  ],
  interaksi: [
    { format: "Story polling", judul: "Polling rasa baru", ide: "Buat polling: varian rasa {menu} berikutnya mau apa?", caption: "Bantu kami pilih rasa baru {menu}! Vote di story ya 🗳️" },
    { format: "Story kuis", judul: "Tebak-tebakan", ide: "Kuis: berapa {menu} yang kami buat hari ini? Tebakan terdekat dapat diskon.", caption: "Tebak berapa {menu} yang kami bikin hari ini? Tebakan paling dekat dapat bonus 🎁" },
  ],
  cerita: [
    { format: "Foto feed", judul: "Kenapa mulai usaha ini", ide: "Ceritakan awal mula {usaha} dan siapa yang memasak.", caption: "Cerita kecil di balik {usaha} 💛 Semua berawal dari dapur rumah dan resep keluarga." },
    { format: "Reels/TikTok", judul: "Sehari jadi penjual", ide: "Rekam potongan kegiatanmu dari subuh sampai antar pesanan.", caption: "A day in my life jualan {menu} dari rumah 🛵 Capek, tapi senang lihat pelanggan puas." },
  ],
};

// Pola mingguan yang seimbang: jualan tidak terus-terusan, ada nilai & kedekatan.
const POLA: Pilar[] = ["produk", "proses", "edukasi", "testimoni", "promo", "interaksi", "cerita"];

const isi = (s: string, menu: string, usaha: string) => s.replaceAll("{menu}", menu || "menu kami").replaceAll("{usaha}", usaha || "kami");

export function buatKalender({ awal, hari = 30, menu, usaha }: { awal: string; hari?: number; menu: string[]; usaha: string }): HariKonten[] {
  const daftarMenu = menu.filter((m) => m.trim()).length ? menu.filter((m) => m.trim()) : [""];
  const momen = momenDalam(awal, hari);
  const hasil: HariKonten[] = [];
  const hitung: Record<Pilar, number> = { produk: 0, proses: 0, testimoni: 0, promo: 0, edukasi: 0, interaksi: 0, cerita: 0 };

  for (let i = 0; i < hari; i++) {
    const d = new Date(ke(awal).getTime() + i * 86_400_000);
    const tgl = str(d);
    const hariKe = d.getDay();
    const m = daftarMenu[i % daftarMenu.length];

    // 1) Momen musiman: hari H, H-1, H-3, H-7, dan hari pertama promosi
    const mm = momen.find((x) => {
      const sisa = selisihHari(tgl, x.tanggal);
      return sisa === 0 || sisa === 1 || sisa === 7 || (x.mulai >= 14 && sisa === x.mulai);
    });
    if (mm) {
      const sisa = selisihHari(tgl, mm.tanggal);
      const label = sisa === 0 ? (/^hari /i.test(mm.nama) ? mm.nama : `Hari ${mm.nama}`) : sisa === 1 ? `Besok ${mm.nama}` : `${mm.nama} H-${sisa}`;
      hasil.push({
        tanggal: tgl, hari: NAMA_HARI[hariKe], pilar: "promo", momen: mm.nama, format: sisa === 0 ? "Foto feed + Story" : "Reels + Story WA",
        judul: label,
        ide: sisa === 0 ? `Ucapkan selamat ${mm.nama} dengan foto ${mm.produk}. Jangan jualan keras, cukup ucapan hangat.` : sisa === 1 ? `Pengingat terakhir pesanan ${mm.produk}, sebutkan sisa slot.` : `${mm.ide} Tampilkan ${mm.produk} berisi ${m || "menu andalan"}.`,
        caption: sisa === 0
          ? `Selamat ${mm.nama} dari ${usaha || "kami"} 🙏 Terima kasih sudah mempercayakan hidangan spesialmu pada kami.`
          : `${label}! ${mm.ide} Slot ${mm.produk} terbatas, amankan pesananmu via WA sekarang 📲`,
      });
      continue;
    }

    // 2) Hari khusus mingguan/bulanan
    let pilar: Pilar = POLA[i % POLA.length];
    const tglBulan = d.getDate();
    if (tglBulan === 25 || tglBulan === 1) pilar = "promo"; // gajian
    else if (hariKe === 4 && !hasil.slice(-3).some((x) => x.pilar === "promo")) pilar = "promo"; // Kamis: buka PO untuk akhir pekan
    else if (pilar === "promo" && hasil.slice(-2).some((x) => x.pilar === "promo")) pilar = "produk"; // jangan jualan berturut-turut

    const bank = IDE[pilar];
    const t = bank[hitung[pilar]++ % bank.length];
    const extra = tglBulan === 25 ? " (tanggal gajian)" : tglBulan === 1 ? " (awal bulan)" : hariKe === 4 && pilar === "promo" ? " untuk akhir pekan" : "";
    hasil.push({
      tanggal: tgl, hari: NAMA_HARI[hariKe], pilar, format: t.format,
      judul: t.judul + extra,
      ide: isi(t.ide, m, usaha),
      caption: isi(t.caption, m, usaha) + (hariKe === 5 ? " Jumat berkah 🤲" : ""),
    });
  }
  return hasil;
}

/** CSV untuk Google Sheets/Excel */
export function csvKalender(k: HariKonten[]) {
  const sel = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return "﻿" + [["Tanggal", "Hari", "Jenis", "Format", "Judul", "Ide", "Caption"], ...k.map((x) => [x.tanggal, x.hari, PILAR[x.pilar].nama, x.format, x.judul, x.ide, x.caption])].map((r) => r.map(sel).join(",")).join("\n");
}

export type IsiPaket = { menu: string; jumlah: number };
export type MenuHarga = { nama: string; harga: number; modal: number };

/** Hitung harga normal, modal, dan untung paket dari menu jualan. Menu yang tak dikenal diabaikan. */
export function hitungPaket(isiPaket: IsiPaket[], menu: MenuHarga[], hargaPaket: number, biayaKemasan = 0) {
  const peta = new Map(menu.map((m) => [m.nama.trim().toLowerCase(), m]));
  let normal = 0, modal = biayaKemasan;
  const dikenal: (IsiPaket & { harga: number })[] = [];
  for (const i of isiPaket) {
    const m = peta.get(i.menu.trim().toLowerCase());
    const n = Math.max(0, Math.round(i.jumlah));
    if (!m || !n) continue;
    normal += m.harga * n;
    modal += m.modal * n;
    dikenal.push({ menu: m.nama, jumlah: n, harga: m.harga });
  }
  const untung = hargaPaket - modal;
  return { isi: dikenal, normal, modal, untung, hemat: normal - hargaPaket, margin: hargaPaket ? (untung / hargaPaket) * 100 : 0 };
}
