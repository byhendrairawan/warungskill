// Panduan izin usaha kuliner rumahan (diperiksa Desember 2026). Aturan bisa berubah: selalu cek situs resmi.
// Sumber: OSS (oss.go.id), BPOM PerBPOM 4/2024 tentang SPP-IRT, BPJPH Program SEHATI 2026 (Keputusan Kepala BPJPH 146/2025).

export type LangkahIzin = { k: string; t: string; d: string };
export type Izin = {
  k: string;
  judul: string;
  singkat: string;
  biaya: string;
  untuk: string;
  situs: { label: string; url: string };
  langkah: LangkahIzin[];
  syarat: string[];
  catatan?: string[];
};

export const IZIN: Izin[] = [
  {
    k: "nib",
    judul: "NIB (Nomor Induk Berusaha)",
    singkat: "Identitas resmi usahamu. Jadi syarat untuk PIRT, sertifikat halal gratis, dan pinjaman KUR.",
    biaya: "Gratis",
    untuk: "Semua usaha, termasuk jualan dari rumah",
    situs: { label: "oss.go.id", url: "https://oss.go.id" },
    syarat: ["KTP (NIK) pemilik", "Email & nomor HP aktif", "Alamat tempat usaha (boleh alamat rumah)", "Perkiraan modal usaha"],
    langkah: [
      { k: "izin-nib-1", t: "Buat akun di oss.go.id", d: "Pilih \"Daftar\", jenis pelaku usaha Orang Perseorangan, skala Usaha Mikro. Aktifkan akun lewat email." },
      { k: "izin-nib-2", t: "Isi data usaha", d: "Masukkan NIK, alamat usaha, dan modal. Untuk usaha makanan rumahan, contoh KBLI: 10710 (roti & kue) atau 56104 (makanan keliling/tempat tidak tetap). Cari KBLI dengan kata kunci produkmu di OSS." },
      { k: "izin-nib-3", t: "Terbitkan & simpan NIB", d: "Setujui pernyataan mandiri, lalu NIB langsung terbit. Unduh PDF-nya dan simpan di HP." },
    ],
  },
  {
    k: "pirt",
    judul: "SPP-IRT (izin PIRT)",
    singkat: "Izin edar makanan olahan rumahan yang dikemas dan tahan lebih dari 7 hari, misalnya keripik, kue kering, sambal botol, frozen food.",
    biaya: "Pendaftaran di OSS tidak dipungut biaya. Cetak label & pelatihan bisa ada biaya sendiri.",
    untuk: "Produk dikemas berlabel, daya simpan lebih dari 7 hari",
    situs: { label: "oss.go.id → SPP-IRT", url: "https://oss.go.id" },
    syarat: ["NIB", "KTP pemilik", "Rancangan label kemasan (bisa dibuat di menu Label Kemasan)", "Denah sederhana dapur produksi", "Surat pernyataan komitmen (disediakan di OSS)"],
    langkah: [
      { k: "izin-pirt-1", t: "Cek apakah produkmu boleh PIRT", d: "Tidak bisa untuk: makanan tahan kurang dari 7 hari, makanan siap saji yang dimakan di tempat, produk dengan klaim kesehatan, susu & olahan daging tertentu, dan minuman beralkohol." },
      { k: "izin-pirt-2", t: "Ajukan lewat OSS", d: "Masuk OSS, pilih Perizinan Berusaha UMKU → SPP-IRT. Isi data produk, unggah label & pernyataan komitmen. Nomor PIRT terbit setelah data divalidasi." },
      { k: "izin-pirt-3", t: "Ikut penyuluhan keamanan pangan (PKP)", d: "Wajib dalam 3 bulan sejak izin terbit. Diadakan dinas kesehatan kabupaten/kota, ada tes akhir (nilai minimal 60)." },
      { k: "izin-pirt-4", t: "Siap pemeriksaan dapur", d: "Petugas memeriksa kebersihan dapur (CPPB-IRT). Siapkan tempat cuci tangan, wadah tertutup, dan dapur bebas hewan." },
      { k: "izin-pirt-5", t: "Cantumkan nomor PIRT di label", d: "Berlaku 5 tahun. Perpanjang lewat OSS paling lambat 1 bulan sebelum habis." },
    ],
    catatan: ["Makanan yang dijual langsung habis (gorengan, nasi bungkus, kue basah harian) cukup NIB, tidak perlu PIRT."],
  },
  {
    k: "halal",
    judul: "Sertifikat halal gratis (SEHATI)",
    singkat: "Sertifikat halal untuk usaha mikro & kecil lewat jalur self-declare, dibiayai pemerintah. Kuota 2026: 1,35 juta sertifikat.",
    biaya: "Gratis selama kuota tersedia",
    untuk: "Usaha mikro/kecil, bahan sudah jelas halal, proses sederhana",
    situs: { label: "ptsp.halal.go.id (SIHALAL)", url: "https://ptsp.halal.go.id" },
    syarat: [
      "NIB skala mikro atau kecil",
      "Bahan sudah pasti halal (daging/ayam dari pemasok atau RPH bersertifikat)",
      "Proses sederhana, alat rumahan atau semi-otomatis",
      "Satu tempat produksi & satu outlet, terpisah dari bahan non-halal",
      "Omzet setahun maksimal Rp15 miliar",
      "Didampingi Pendamping PPH (gratis)",
    ],
    langkah: [
      { k: "izin-halal-1", t: "Cek bahan berisiko", d: "Pakai menu Asisten Halal untuk menandai bahan yang wajib berlogo halal (daging, kecap, keju, perisa, dll.)." },
      { k: "izin-halal-2", t: "Buat akun SIHALAL", d: "Daftar di ptsp.halal.go.id memakai NIB, pilih jalur Self Declare." },
      { k: "izin-halal-3", t: "Hubungi Pendamping PPH", d: "Pendamping memeriksa bahan & cara masak, lalu membantu mengisi dokumen: daftar bahan, alur produksi, ikrar halal, dan manual SJPH." },
      { k: "izin-halal-4", t: "Tunggu verifikasi & fatwa", d: "Setelah disetujui, sertifikat bisa diunduh dari SIHALAL. Pasang logo halal di kemasan & lapak." },
    ],
    catatan: ["Sejak Oktober 2026 produk makanan & minuman usaha mikro-kecil wajib bersertifikat halal (kecuali produk non-halal yang diberi keterangan jelas).", "Bantuan BPJPH: layanan@halal.go.id atau situs halal.go.id."],
  },
];

export const SEMUA_LANGKAH_IZIN = IZIN.flatMap((i) => i.langkah.map((l) => l.k));
