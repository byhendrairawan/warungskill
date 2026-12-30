// Jalur Mentor: enam tahap dari belum punya usaha sampai usahanya rapi. Isi saja, tanpa tampilan.
// Kunci `k` disimpan di profiles.checklist (paling banyak 4.000 huruf). Delapan kunci lama dari "Langkah mulai usaha"
// (pilih-menu, hitung-hpp, belanja, masak-coba, tes-rasa, promosi, toko, pesanan) dipakai lagi supaya centang lama terbawa.

/** Tanda dari data siswa yang membuat tugas selesai sendiri (lihat lib/jalur.ts) */
export type Otomatis = "rencana-menu" | "hpp" | "harga-aman" | "rencana-aman" | "nib" | "toko" | "jual-1" | "jual-7" | "jual-20" | "pengeluaran" | "stok" | "pelanggan";

export type TugasMentor = {
  k: string;
  t: string;
  kenapa: string;
  cara: string[];
  salah: string;
  aksi?: { href: string; t: string };
  video?: { kelas: string; id: string; t: string };
  kasus?: string;
  /** Tidak wajib untuk lanjut ke tahap berikutnya */
  opsional?: boolean;
  otomatis?: Otomatis;
};
export type TahapMentor = { k: string; judul: string; tujuan: string; lanjut: string; tugas: TugasMentor[] };

export const TAHAP: TahapMentor[] = [
  {
    k: "pilih", judul: "Pilih usaha", tujuan: "Tahu mau jual apa, ke siapa, dan dengan uang berapa.", lanjut: "Menu dan calon pembelinya sudah jelas.",
    tugas: [
      { k: "m-modal", t: "Pisahkan uang modal", kenapa: "Uang usaha yang bercampur dengan uang dapur membuatmu tidak tahu usahanya untung atau rugi.",
        cara: ["Tentukan jumlah yang kalau hilang tidak mengganggu makan, sekolah anak, dan cicilan.", "Simpan di dompet, amplop, atau rekening terpisah.", "Belanjakan paling banyak dua pertiganya di awal. Sisanya cadangan."],
        salah: "Memulai dari utang atau pinjaman online. Cicilannya jalan terus walaupun jualan belum ramai.", kasus: "ayam-bakar-ko" },
      { k: "m-pembeli", t: "Tentukan siapa pembelinya", kenapa: "Menu, harga, dan jam jualan mengikuti pembeli. Anak sekolah dan orang kantor tidak membeli hal yang sama.",
        cara: ["Tulis 20 orang atau tempat di sekitarmu yang mungkin membeli: tetangga, sekolah, kantor, pengajian.", "Tanya lima orang: biasa beli jajan apa, jam berapa, dan habis berapa.", "Pilih satu kelompok dulu dan tulis di Rencana Usaha."],
        salah: "Menjawab \"semua orang\". Kalau pembelinya semua orang, promosinya tidak mengena ke siapa pun.",
        aksi: { href: "/rencana", t: "Tulis di Rencana Usaha" }, video: { kelas: "food-delivery", id: "1223W_kRLL8FMT7xxGGTES8nEiawCviaU", t: "Buyer persona" }, kasus: "warteg-glagahsari" },
      { k: "pilih-menu", t: "Pilih satu menu andalan", kenapa: "Satu menu lebih mudah dijaga rasanya, belanjanya sedikit, dan sisanya kecil.",
        cara: ["Buka Ide Usaha, isi modal dan alat yang sudah kamu punya.", "Pilih yang tingkatnya Mudah dan pernah kamu masak.", "Buat Rencana Usaha dari menu itu."],
        salah: "Langsung membuka 10 menu. Bahan menumpuk dan tidak ada yang dikenal pembeli.",
        aksi: { href: "/alat/ide-usaha", t: "Cari ide dari modalku" }, video: { kelas: "branding", id: "1qNEzJ3SwuNsK5QBjKa1mNv5FW1EE9Vzo", t: "Menilai produk yang pas untuk dijual" }, otomatis: "rencana-menu" },
      { k: "m-pesaing", t: "Cek tiga penjual terdekat", kenapa: "Kamu perlu tahu harga pasaran sebelum menentukan hargamu sendiri.",
        cara: ["Datangi atau buka di aplikasi tiga penjual menu yang mirip.", "Catat harga, ukuran porsi, kemasan, dan jam ramainya.", "Tulis satu hal yang bisa kamu buat lebih baik, misalnya porsi, kebersihan, atau antar gratis."],
        salah: "Memilih jadi yang paling murah. Penjual lama bisa menurunkan harga lebih lama daripada kamu.",
        aksi: { href: "/rencana", t: "Tulis di Rencana Usaha" }, video: { kelas: "food-delivery", id: "1hoWkwiD3nBf9kG0hRmAkxK9WUOdZurDg", t: "Riset dan analisa kompetitor" } },
    ],
  },
  {
    k: "hitung", judul: "Hitung dulu", tujuan: "Tahu modal per porsi, harga jual, dan kapan balik modal.", lanjut: "Untung per porsi masuk akal dan modal awalnya cukup.",
    tugas: [
      { k: "hitung-hpp", t: "Hitung modal per porsi (HPP)", kenapa: "Tanpa angka ini kamu bisa laku banyak tapi uangnya tidak bertambah.",
        cara: ["Buka Kalkulator HPP, mulai dari resep yang kamu pilih.", "Ganti harga bahan sesuai struk belanjamu.", "Masukkan kemasan, gas, dan bahan yang terbuang, lalu simpan."],
        salah: "Hanya menghitung bahan utama. Kemasan, gas, minyak, dan tenaga sering lupa.",
        aksi: { href: "/hpp", t: "Buka Kalkulator HPP" }, kasus: "geprek-bunda", otomatis: "hpp" },
      { k: "m-harga", t: "Tentukan harga jual", kenapa: "Harga harus menutup modal, bahan terbuang, dan memberi upah untuk waktumu.",
        cara: ["Usahakan modal paling banyak 45% dari harga jual.", "Bandingkan dengan harga tiga penjual yang sudah kamu catat.", "Kalau hargamu jauh lebih mahal, kecilkan modal atau ubah porsinya."],
        salah: "Ikut harga tetangga tanpa menghitung. Modal mereka bisa berbeda dari modalmu.",
        aksi: { href: "/rencana", t: "Cek di Rencana Usaha" }, kasus: "donat-x", otomatis: "harga-aman" },
      { k: "m-rencana", t: "Lengkapi Rencana Usaha", kenapa: "Kamu melihat keadaan sepi, biasa, dan ramai sebelum uangnya keluar.",
        cara: ["Isi modal, alat yang masih harus dibeli, dan biaya tetap.", "Isi perkiraan laku dengan angka yang rendah dulu.", "Bereskan semua catatan merah sebelum belanja alat."],
        salah: "Mengisi perkiraan laku dengan angka harapan, bukan angka yang paling mungkin.",
        aksi: { href: "/rencana", t: "Buka Rencana Usaha" }, kasus: "latihan-ramai-tapi-tipis", otomatis: "rencana-aman" },
      { k: "m-batas", t: "Tulis batas berhenti", kenapa: "Keputusan berhenti atau ganti menu lebih mudah dibuat sekarang daripada saat sudah lelah dan rugi.",
        cara: ["Tentukan berapa uang yang paling banyak boleh hilang.", "Tentukan tanggal evaluasi, misalnya 30 hari setelah buka.", "Beri tahu satu orang di rumah supaya ada yang mengingatkan."],
        salah: "Menambah modal terus karena sayang dengan uang yang sudah keluar.", kasus: "ayam-bakar-ko" },
    ],
  },
  {
    k: "coba", judul: "Uji coba", tujuan: "Rasa dan takarannya tetap, dan orang mau membayar.", lanjut: "Rasa dan takaran sudah tetap, masukan sudah dipakai.",
    tugas: [
      { k: "belanja", t: "Belanja untuk satu kali masak", kenapa: "Percobaan pertama hampir selalu ada yang diubah. Jangan beli banyak dulu.",
        cara: ["Buat daftar belanja dari resepnya.", "Beli ukuran kecil dan simpan struknya.", "Masukkan harga di struk ke Harga Bahan supaya hitunganmu sesuai."],
        salah: "Langsung belanja grosir karena lebih murah per kilonya.", aksi: { href: "/alat/belanja", t: "Buat daftar belanja" } },
      { k: "masak-coba", t: "Masak percobaan", kenapa: "Kamu tahu lama masak yang sebenarnya dan jumlah porsi yang jadi.",
        cara: ["Pakai mode masak di halaman resep.", "Timbang bahan, jangan dikira-kira.", "Catat jam mulai, jam selesai, dan jumlah yang jadi. Perbaiki di Rencana Usaha."],
        salah: "Mengubah tiga hal sekaligus. Ubah satu saja tiap percobaan supaya tahu penyebabnya.", aksi: { href: "/resep", t: "Buka resep" } },
      { k: "tes-rasa", t: "Minta 10 orang mencicipi", kenapa: "Keluarga cenderung memuji. Kamu butuh jawaban jujur sebelum menjual.",
        cara: ["Pilih orang dari kelompok pembelimu, bukan hanya keluarga.", "Tanya: apa yang kurang, mau bayar berapa, dan mau beli lagi atau tidak.", "Tulis jawabannya. Keluhan yang muncul tiga kali harus diperbaiki."],
        salah: "Bertanya \"enak, kan?\". Orang akan menjawab iya karena sungkan." },
      { k: "m-takaran", t: "Tulis takaran dan cara masak tetap", kenapa: "Pembeli kembali karena rasanya sama dengan kemarin.",
        cara: ["Tulis takaran dalam gram dan sendok, lama masak, dan besar api.", "Tulis berat atau isi satu porsi.", "Tempel di dapur supaya orang rumah bisa membantu."],
        salah: "Menyimpan takaran di kepala. Saat pesanan ramai, takarannya berubah.", video: { kelas: "food-delivery", id: "1HstBSzdbvpjR6h2G0SHHkZc-pMFOTf8z", t: "SOP makanan online" }, kasus: "djowo-klaten" },
      { k: "m-tahan", t: "Uji daya tahan dan kemasan", kenapa: "Makanan harus tetap layak saat sampai di tangan pembeli.",
        cara: ["Simpan beberapa porsi di kemasannya. Cek setelah 2, 4, dan 8 jam.", "Bawa keliling naik motor 20 menit. Lihat tumpah, lembek, atau berembun.", "Tentukan batas waktu makan dan tulis di kemasan."],
        salah: "Menjual lagi sisa kemarin tanpa memberi tahu pembeli.", aksi: { href: "/alat/label", t: "Buat label kemasan" } },
    ],
  },
  {
    k: "siap", judul: "Siap buka", tujuan: "Izin, tempat memesan, dan pembeli pertama sudah siap.", lanjut: "NIB dan cara memesan sudah siap.",
    tugas: [
      { k: "m-nib", t: "Urus NIB", kenapa: "NIB gratis dan menjadi syarat PIRT, sertifikat halal gratis, dan pinjaman KUR.",
        cara: ["Siapkan KTP, email, dan alamat usaha.", "Daftar sebagai usaha mikro perorangan di oss.go.id.", "Ikuti Panduan Izin, tandai sampai NIB terbit."],
        salah: "Membayar calo. Pendaftarannya bisa kamu kerjakan sendiri.", aksi: { href: "/alat/izin", t: "Buka Panduan Izin" }, otomatis: "nib" },
      { k: "m-halal", t: "Cek bahan halal dan label", kenapa: "Produk makanan usaha mikro dan kecil sudah wajib bersertifikat halal, dan banyak pembeli menanyakannya.",
        cara: ["Periksa bahanmu di Asisten Halal.", "Ganti bahan yang belum berlogo halal.", "Kalau produkmu tahan lebih dari 7 hari dan dikemas, urus juga PIRT."],
        salah: "Memasang logo halal sebelum sertifikatnya terbit.", aksi: { href: "/alat/halal", t: "Buka Asisten Halal" } },
      { k: "promosi", t: "Siapkan foto dan gambar promosi", kenapa: "Orang yang belum pernah mencoba hanya bisa menilai dari foto dan harga.",
        cara: ["Foto di dekat jendela pada pagi hari, latar polos.", "Tulis nama menu, harga, cara pesan, dan jam buka.", "Buat gambarnya di Studio Promosi."],
        salah: "Memakai foto orang lain. Pembeli kecewa begitu barangnya datang.", aksi: { href: "/alat/desain", t: "Buka Studio Promosi" } },
      { k: "toko", t: "Buka toko online", kenapa: "Pembeli bisa melihat menu dan memesan tanpa bertanya harga satu per satu.",
        cara: ["Isi nama usaha, nomor WhatsApp, dan cara pesan.", "Masukkan menu andalan dengan foto dan harganya.", "Buka link-nya dari HP lain dan coba memesan."],
        salah: "Menunggu tokonya sempurna. Satu menu dengan foto jelas sudah cukup.", aksi: { href: "/toko-saya", t: "Atur toko online" }, otomatis: "toko" },
      { k: "m-20-orang", t: "Hubungi 20 calon pembeli", kenapa: "Pembeli pertama hampir selalu orang yang sudah mengenalmu.",
        cara: ["Ambil daftar 20 orang dari tahap pertama.", "Kirim pesan pribadi, sebut namanya, tawarkan tanggal pesan dan ambil.", "Minta DP untuk pesanan besar."],
        salah: "Hanya memasang status WA lalu menunggu.", aksi: { href: "/alat/konten", t: "Buat kalimat promosinya" }, kasus: "kebab-endul" },
    ],
  },
  {
    k: "buka", judul: "Buka 30 hari", tujuan: "Punya catatan jualan yang nyata, bukan perasaan.", lanjut: "Ada catatan 20 hari jualan dan pengeluarannya.",
    tugas: [
      { k: "pesanan", t: "Terima pesanan pertama dan catat", kenapa: "Kebiasaan mencatat paling mudah dimulai dari pesanan pertama.",
        cara: ["Tambahkan menumu beserta modalnya.", "Catat lewat kasir setiap ada yang membeli.", "Tanya pembeli: tahu dari mana, dan apa yang perlu diperbaiki."],
        salah: "Memberi gratis ke semua kenalan. Beri harga perkenalan, tapi tetap dicatat.", aksi: { href: "/jualan", t: "Catat jualan" }, otomatis: "jual-1" },
      { k: "m-catat7", t: "Catat jualan 7 hari", kenapa: "Setelah seminggu, kamu tahu hari dan menu yang ramai.",
        cara: ["Catat tiap hari sebelum tidur, termasuk hari sepi.", "Masak mengikuti yang laku kemarin, bukan mengikuti harapan.", "Lihat evaluasi mingguan di Beranda."],
        salah: "Hanya mencatat hari yang ramai. Hitungannya jadi terlihat terlalu bagus.", aksi: { href: "/jualan", t: "Catat jualan" }, kasus: "latihan-sisa-tiap-hari", otomatis: "jual-7" },
      { k: "m-keluar", t: "Catat pengeluaran", kenapa: "Uang masuk belum tentu untung. Belanja, gas, dan bensin harus ikut dihitung.",
        cara: ["Catat setiap selesai belanja, sekecil apa pun.", "Ambil upah untuk dirimu dengan jumlah tetap, dan catat sebagai gaji.", "Bandingkan uang masuk dan keluar di Laporan."],
        salah: "Memakai uang jualan untuk belanja rumah tanpa dicatat.", aksi: { href: "/jualan/pengeluaran", t: "Catat pengeluaran" }, kasus: "dapur-teh-end", otomatis: "pengeluaran" },
      { k: "m-catat20", t: "Kumpulkan catatan 20 hari jualan", kenapa: "Dua puluh hari cukup untuk melihat pola, bukan kebetulan.",
        cara: ["Pertahankan jam buka yang sama supaya pembeli hafal.", "Tiap minggu ubah satu hal saja: jam, harga, atau cara promosi.", "Bandingkan minggu ini dengan minggu lalu."],
        salah: "Ganti menu setelah tiga hari sepi.", aksi: { href: "/jualan/laporan", t: "Lihat laporan" }, kasus: "djowo-klaten", otomatis: "jual-20" },
      { k: "m-evaluasi", t: "Putuskan: lanjut, ubah, atau berhenti", kenapa: "Kamu sudah punya angka untuk mengambil keputusan.",
        cara: ["Bandingkan porsi laku dengan Rencana Usaha.", "Lanjut bila untung dan pembelinya kembali. Ubah bila laku tapi untungnya tipis.", "Berhenti atau ganti menu bila batas yang kamu tulis sudah lewat."],
        salah: "Menilai dari capeknya, bukan dari catatannya.", aksi: { href: "/rencana", t: "Bandingkan dengan rencana" } },
    ],
  },
  {
    k: "tumbuh", judul: "Rapikan dan tumbuh", tujuan: "Untung stabil dan usahanya tidak bergantung pada satu hari ramai.", lanjut: "Untung stabil beberapa bulan. Ulangi evaluasinya tiap bulan.",
    tugas: [
      { k: "m-analisis", t: "Pilah menu untung dan menu beban", kenapa: "Menu yang laris belum tentu yang memberi untung paling besar.",
        cara: ["Buka Analisis Menu.", "Naikkan harga atau kecilkan modal menu yang laris tapi tipis.", "Hentikan menu yang jarang laku dan untungnya kecil."],
        salah: "Menambah menu baru sebelum membuang menu yang membebani.", aksi: { href: "/jualan/analisis", t: "Buka Analisis Menu" }, video: { kelas: "foodiz", id: "1WVSGe7Lr8_WpOcgMKQu_xvJvkf1OUL8P", t: "Menaikkan omzet tanpa menambah pembeli" }, kasus: "latihan-ramai-tapi-tipis" },
      { k: "m-stok", t: "Atur stok bahan", kenapa: "Kehabisan bahan menghentikan jualan, kelebihan bahan membuang uang.",
        cara: ["Masukkan 5 sampai 10 bahan yang paling sering dipakai.", "Isi batas menipisnya.", "Pakai bahan yang dibeli lebih dulu."],
        salah: "Mencatat semua bahan sekaligus lalu berhenti karena repot.", aksi: { href: "/jualan/stok", t: "Atur stok" }, video: { kelas: "foodiz", id: "1-XfNuE5wpAoEYmiQQQ8-I4PWF9Y_OajZ", t: "SOP proses pembelian" }, otomatis: "stok" },
      { k: "m-langganan", t: "Rawat langganan", kenapa: "Menjual lagi ke pembeli lama lebih mudah daripada mencari pembeli baru.",
        cara: ["Simpan nama dan nomor WA pembeli yang mengizinkan.", "Sapa saat ada menu yang mereka suka, paling sering seminggu sekali.", "Tanya kabar pesanan terakhir."],
        salah: "Mengirim promo tiap hari ke semua nomor.", aksi: { href: "/jualan/pelanggan", t: "Catat pelanggan" }, otomatis: "pelanggan" },
      { k: "m-ojol", t: "Masuk ojol dengan harga yang benar", kenapa: "Komisi aplikasi memakan untung kalau harganya sama dengan harga warung.",
        cara: ["Hitung harga khusus aplikasi.", "Daftar satu aplikasi dulu.", "Cek untung setelah promo sebelum ikut diskon."],
        salah: "Ikut semua promo supaya ramai, lalu rugi di tiap pesanan.", opsional: true, aksi: { href: "/alat/harga-jual", t: "Hitung harga ojol" }, video: { kelas: "food-delivery", id: "1cwnfLxLj-Axh-3-4a8uL4N5hPWwctZ35", t: "Persiapan daftar GoFood dan GrabFood" }, kasus: "latihan-harga-ojol" },
      { k: "m-tambah", t: "Tambah satu hal, satu per satu", kenapa: "Cabang, karyawan, dan menu baru sama-sama butuh uang dan perhatian.",
        cara: ["Tunggu untung stabil paling sedikit tiga bulan.", "Pilih satu: menu baru, orang yang membantu, atau tempat baru.", "Buat Rencana Usaha baru untuk pilihan itu sebelum mengeluarkan uang."],
        salah: "Membuka beberapa usaha sekaligus.", opsional: true, aksi: { href: "/rencana", t: "Hitung rencananya" }, kasus: "ayam-bakar-ko" },
    ],
  },
];

export const SEMUA_TUGAS = TAHAP.flatMap((t) => t.tugas);
export const cariTugas = (k: string | null) => SEMUA_TUGAS.find((t) => t.k === k);
