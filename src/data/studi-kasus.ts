// Studi kasus kisah nyata. Aturan: hanya fakta yang tertulis di sumber, diringkas dengan kalimat sendiri, tautan sumber wajib.
// Hitungan atau tafsir dari kami ditulis sebagai "Hitungan kami". Nama orang tidak ditulis, cukup nama usahanya.
// Latihan (contoh rekaan yang diberi tanda) ada di studi-latihan.ts, karena memakai harga resep dan hanya dihitung di server.

export type PilihanKasus = { t: string; tanggapan: string; baik?: boolean };
export type Kasus = {
  slug: string;
  jenis: "nyata" | "latihan";
  judul: string;
  usaha: string;
  topik: string;
  ringkas: string;
  situasi: string[];
  angka: { label: string; nilai: string; ket?: string }[];
  tanya: string;
  pilihan: PilihanKasus[];
  bahas: string[];
  pelajaran: string[];
  terapkan: { href: string; t: string };
  sumber?: { nama: string; url: string; terbit: string; catatan?: string };
};

export const KISAH_NYATA: Kasus[] = [
  {
    slug: "ayam-bakar-ko", jenis: "nyata", judul: "Ramai, lalu tutup di tahun kedua", usaha: "Ayam Bakar KO, Lembang", topik: "Modal dan fokus",
    ringkas: "Pesanannya naik terus, tapi modal terpakai untuk hal lain dan pemiliknya mengurus tiga usaha.",
    situasi: [
      "Pemilik Ayam Bakar KO mencoba resepnya sejak awal 2019. Untuk modal, ia menjual mobil pribadinya.",
      "Pesanan sempat meningkat. Di saat yang sama, sebagian modal dipakai membeli mobil bekas untuk keluarga, dan ia juga mengurus ternak lele serta jualan baju anak.",
      "Orang lewat jarang mampir ke kedainya. Sasaran pembelinya bergeser dari warga Lembang ke wisatawan, lalu PPKM datang.",
    ],
    angka: [{ label: "Mulai", nilai: "2019" }, { label: "Tutup", nilai: "Tahun kedua" }, { label: "Usaha yang diurus bersamaan", nilai: "3" }],
    tanya: "Pesanan sedang naik dan uang modal masih ada. Apa yang kamu dahulukan?",
    pilihan: [
      { t: "Beli kendaraan supaya kerja lebih mudah", tanggapan: "Ini yang terjadi di kisahnya. Uang modal berkurang tepat saat usaha membutuhkannya untuk belanja dan bertahan." },
      { t: "Simpan sebagai cadangan dan perbaiki kedainya", tanggapan: "Cadangan membuatmu bisa bertahan saat sepi. Kedai yang jarang disinggahi juga perlu dibereskan sebelum hal lain.", baik: true },
      { t: "Buka usaha kedua supaya pemasukan bertambah", tanggapan: "Perhatianmu terbagi. Di kisah ini, tiga usaha berjalan bersamaan dan semuanya minta diurus." },
    ],
    bahas: [
      "Pemiliknya menyebut lima penyebab: pengelolaan modal lemah, lokasi kurang bagus, PPKM, fokus bercabang, dan sasaran pembeli kurang tepat.",
      "Empat dari lima bisa dicegah sebelum buka: pisahkan uang usaha, uji lokasinya beberapa hari, pilih satu kelompok pembeli, dan jalankan satu usaha dulu.",
    ],
    pelajaran: ["Uang modal hanya untuk usaha. Kebutuhan keluarga dari uang lain.", "Selesaikan satu usaha sampai stabil sebelum membuka yang lain.", "Tulis batas rugi dan tanggal evaluasi sebelum mulai."],
    terapkan: { href: "/rencana", t: "Cek uang cadanganmu" },
    sumber: { nama: "UKM Indonesia", url: "https://ukmindonesia.id/baca-deskripsi-posts/belajar-dari-kegagalan-bisnis-kuliner-ayam-bakar-ko", terbit: "24 Juni 2022" },
  },
  {
    slug: "djowo-klaten", jenis: "nyata", judul: "Hari pertama 17 porsi, sekarang ratusan", usaha: "Djowo Klaten, Tangerang", topik: "Konsisten",
    ringkas: "Mulai tanpa sewa tempat, menjaga timbangan dan kaldu, lalu tumbuh pelan-pelan.",
    situasi: [
      "Pasangan pemilik Djowo Klaten mulai berjualan mi Jawa saat berusia 50 tahun.",
      "Mereka membuka di food court dengan bagi hasil, jadi tidak perlu membayar sewa di awal.",
      "Hari pertama hanya laku 17 porsi, di bawah target mereka.",
    ],
    angka: [{ label: "Modal bahan awal", nilai: "±Rp1 juta" }, { label: "Peralatan", nilai: "±Rp5 juta" }, { label: "Laku hari pertama", nilai: "17 porsi" }, { label: "Paling ramai", nilai: "350 porsi", ket: "per hari, setelah lebih dari 10 tahun" }],
    tanya: "Hari pertama hanya laku 17 porsi. Apa langkahmu?",
    pilihan: [
      { t: "Ganti menu, mungkin tidak cocok", tanggapan: "Satu hari belum cukup untuk menilai. Kamu belum tahu masalahnya rasa, harga, atau orang belum kenal." },
      { t: "Jaga rasanya sama, catat, dan perluas cara orang menemukanmu", tanggapan: "Ini yang mereka lakukan: takaran dan kaldu dijaga, lalu promosi lewat media sosial, aplikasi pesan antar, dan Google.", baik: true },
      { t: "Diskon besar supaya ramai", tanggapan: "Bisa ramai sebentar, tapi kamu belum tahu apakah orang mau membeli dengan harga biasa." },
    ],
    bahas: [
      "Tanpa sewa tempat, hari yang sepi tidak langsung menghabiskan uang. Itu memberi waktu untuk memperbaiki.",
      "Sekitar 70% pemasukan mereka datang dari mi Jawa, menu yang sejak awal jadi andalan. Kini ada 5 cabang dan 22 karyawan.",
    ],
    pelajaran: ["Pilih tempat dengan biaya tetap sekecil mungkin di awal.", "Timbang tiap porsi supaya rasa dan modalnya tetap.", "Nilai usahamu dari beberapa minggu, bukan dari satu hari."],
    terapkan: { href: "/mentor#coba", t: "Tulis takaran tetapmu" },
    sumber: { nama: "UKM Indonesia", url: "https://ukmindonesia.id/baca-deskripsi-posts/kisah-inspiratif-umkm-jatuh-bangun-djowo-klaten-hingga-laku-ratusan-porsi-per-hari", terbit: "28 November 2023" },
  },
  {
    slug: "kebab-endul", jenis: "nyata", judul: "Mulai dari PO di grup WhatsApp", usaha: "Kebab Endul, Bekasi", topik: "Pembeli pertama",
    ringkas: "Modal Rp5 juta, alat bekas, dan pembeli pertama dari grup orang tua murid.",
    situasi: [
      "Pemiliknya mulai dengan modal Rp5 juta dari kerja sama bagi hasil dengan tetangga. Peralatannya sebagian besar bekas.",
      "Awalnya ia membeli kebab dari pembuat lain lalu memberi merek sendiri. Pembelinya dari grup WhatsApp orang tua murid dan arisan, dengan sistem pesan dulu.",
      "Kemudian pabrik yang memasok kebabnya bangkrut dan usahanya berhenti dua bulan.",
    ],
    angka: [{ label: "Modal awal", nilai: "Rp5 juta" }, { label: "Berhenti", nilai: "2 bulan" }, { label: "Sewa kios pertama", nilai: "Rp15 juta", ket: "per tahun, setelah usahanya berjalan" }],
    tanya: "Pemasok satu-satunya tutup dan kamu tidak punya barang. Apa pilihanmu?",
    pilihan: [
      { t: "Cari pemasok lain yang sama persis", tanggapan: "Bisa jadi jalan sementara, tapi kamu tetap bergantung pada satu orang." },
      { t: "Belajar membuat sendiri dan siapkan pemasok cadangan", tanggapan: "Ini jalan yang diambil. Ia belajar membuat sendiri, lalu variannya bertambah.", baik: true },
      { t: "Berhenti dan mulai usaha lain", tanggapan: "Pembelinya sudah ada. Yang hilang pemasoknya, bukan pasarnya." },
    ],
    bahas: [
      "Dengan pesan dulu, uang pembeli masuk sebelum belanja dan hampir tidak ada barang sisa. Kios baru disewa setelah penjualannya terbukti.",
      "Menurut pemiliknya, omzet paling tinggi sekitar Rp100 juta sebulan dengan sekitar 300 reseller. Itu omzet, bukan untung, dan dicapai setelah beberapa tahun.",
    ],
    pelajaran: ["Mulai dari orang yang sudah mengenalmu.", "Sewa tempat setelah ada pembeli tetap.", "Punya cadangan untuk pemasok bahan yang paling penting."],
    terapkan: { href: "/jualan/pesanan", t: "Buka daftar pesanan PO" },
    sumber: { nama: "detikFinance", url: "https://finance.detik.com/solusiukm/d-8542435/dari-modal-rp-5-juta-kebab-endul-kuasai-jaringan-reseller-hingga-horeca", terbit: "22 Juni 2026" },
  },
  {
    slug: "geprek-bunda", jenis: "nyata", judul: "Modal yang tidak terhitung Rp217.000", usaha: "Ayam Geprek Bunda, Sidoarjo", topik: "HPP",
    ringkas: "Peneliti menghitung ulang modalnya. Ternyata lebih besar 28% dari hitungan pemilik.",
    situasi: ["Ayam Geprek Bunda menjual Rp15.000 per porsi.", "Pemiliknya menghitung biaya produksi Rp772.667. Peneliti menghitung ulang dengan memasukkan semua biaya, dan hasilnya Rp989.667."],
    angka: [{ label: "Hitungan pemilik", nilai: "Rp772.667" }, { label: "Hitungan lengkap", nilai: "Rp989.667" }, { label: "Harga jual", nilai: "Rp15.000" }, { label: "Harga menurut peneliti", nilai: "Rp19.000", ket: "untuk untung 50%" }],
    tanya: "Menurutmu, biaya apa yang paling sering lupa dihitung?",
    pilihan: [
      { t: "Ayam dan cabai", tanggapan: "Bahan utama justru paling jarang lupa, karena uangnya keluar tiap hari." },
      { t: "Biaya tetap dan upah pemilik", tanggapan: "Benar. Menurut penelitian itu, biaya tetap tidak semuanya dihitung, dan upah kerja tidak dipisahkan dari gaji pemilik.", baik: true },
      { t: "Diskon untuk teman", tanggapan: "Ini juga bocor, tetapi bukan penyebab yang disebut penelitiannya." },
    ],
    bahas: ["Hitungan kami: selisih Rp217.000 berarti modal sebenarnya sekitar 28% lebih besar dari perkiraan pemilik.", "Menaikkan harga dari Rp15.000 ke Rp19.000 sekaligus bisa mengejutkan pembeli. Kamu bisa menaikkan bertahap, mengecilkan modal, atau membuat ukuran porsi baru."],
    pelajaran: ["Masukkan gas, listrik, alat yang aus, dan upahmu sendiri ke HPP.", "Hitung ulang HPP tiap harga bahan berubah."],
    terapkan: { href: "/hpp", t: "Hitung HPP lengkap" },
    sumber: { nama: "Jurnal Budgeting, Politeknik Negeri Medan", url: "https://ojs.polmed.ac.id/index.php/budgeting/article/download/3318/1478/11795", terbit: "2026", catatan: "Jurnal ini mengutip penelitian Parahita dkk. (2024) tentang Ayam Geprek Bunda." },
  },
  {
    slug: "donat-x", jenis: "nyata", judul: "Donat laku, tenaga tidak dibayar", usaha: "UMKM Donat X (nama disamarkan peneliti)", topik: "Harga jual",
    ringkas: "Upah kerja tidak masuk hitungan, jadi harga jualnya terlalu rendah Rp625 per donat.",
    situasi: ["Peneliti membandingkan dua cara menghitung modal satu donat di sebuah usaha kecil.", "Cara yang dipakai usaha itu tidak memasukkan upah orang yang membuat donatnya."],
    angka: [{ label: "Modal versi usaha", nilai: "Rp1.181" }, { label: "Modal lengkap", nilai: "Rp1.597" }, { label: "Harga versi usaha", nilai: "Rp1.771" }, { label: "Harga dari modal lengkap", nilai: "Rp2.396" }],
    tanya: "Kamu membuat donat sendiri tanpa karyawan. Perlu menghitung upah?",
    pilihan: [
      { t: "Tidak perlu, kan dikerjakan sendiri", tanggapan: "Selama kamu sendiri, tidak terasa. Begitu sakit atau butuh pembantu, harganya tidak cukup untuk membayar orang." },
      { t: "Perlu, walaupun kecil", tanggapan: "Benar. Harga yang sudah memuat upah tetap cukup saat nanti kamu dibantu orang lain.", baik: true },
      { t: "Nanti saja kalau sudah besar", tanggapan: "Menaikkan harga setelah punya banyak langganan jauh lebih sulit." },
    ],
    bahas: ["Hitungan kami: dengan harga Rp1.771, untung yang dikira Rp590 per donat ternyata tinggal sekitar Rp174.", "Kalau laku 200 donat sehari, selisihnya sekitar Rp83.000 per hari."],
    pelajaran: ["Upahmu adalah biaya, bukan untung.", "Angka kecil per potong jadi besar bila dikali jumlah yang laku."],
    terapkan: { href: "/rencana", t: "Lihat untung per jam kerjamu" },
    sumber: { nama: "Saintek, Universitas Katolik Musi Charitas", url: "https://journal.ukmc.ac.id/index.php/jsti/article/download/1810/1630/9370", terbit: "Juli 2024" },
  },
  {
    slug: "dapur-teh-end", jenis: "nyata", judul: "Keripik bawang yang untungnya semu", usaha: "Dapur Teh End, Depok", topik: "Pengeluaran",
    ringkas: "Yang dihitung hanya bahan baku dan kemasan. Biaya lain ternyata lebih besar.",
    situasi: ["Dapur Teh End menjual keripik bawang dalam tiga ukuran. Pada Mei 2023 penjualannya Rp2.555.000.", "Pemiliknya menghitung bahan baku dan kemasan. Peneliti menambahkan tenaga kerja dan biaya dapur lain."],
    angka: [{ label: "Penjualan sebulan", nilai: "Rp2.555.000" }, { label: "Biaya versi pemilik", nilai: "Rp964.873" }, { label: "Biaya lengkap", nilai: "Rp2.226.073" }, { label: "Harga 150 gram", nilai: "Rp15.000", ket: "disarankan peneliti Rp21.465" }],
    tanya: "Untung di atas kertas Rp1,5 juta, tapi uangnya tidak terasa. Apa yang kamu periksa dulu?",
    pilihan: [
      { t: "Jumlah pembelinya", tanggapan: "Menambah pembeli pada harga yang terlalu rendah hanya menambah capek." },
      { t: "Semua uang yang keluar sebulan", tanggapan: "Benar. Setelah semua biaya masuk, terlihat ke mana uangnya pergi.", baik: true },
      { t: "Promosinya", tanggapan: "Promosi baru berguna setelah tiap bungkus benar-benar memberi untung." },
    ],
    bahas: ["Hitungan kami: untung versi pemilik sekitar Rp1.590.000. Setelah semua biaya dihitung, tinggal sekitar Rp329.000.", "Harga saran peneliti memakai target untung 62%. Kamu bisa memakai target yang lebih rendah, asal semua biayanya sudah masuk."],
    pelajaran: ["Catat semua pengeluaran, bukan hanya belanja bahan.", "Periksa untung sebulan sekali dari uang yang benar-benar keluar."],
    terapkan: { href: "/jualan/pengeluaran", t: "Catat pengeluaranmu" },
    sumber: { nama: "Jurnal Kajian Akuntansi, Auditing dan Perpajakan, Universitas Gunadarma", url: "https://ejournal.gunadarma.ac.id/index.php/jkaap/article/download/13042/3555", terbit: "Juni 2025" },
  },
  {
    slug: "warteg-glagahsari", jenis: "nyata", judul: "Bertahan dua puluh tahun, lalu pamit", usaha: "Warteg Glagahsari, Yogyakarta", topik: "Pembeli dan untung tipis",
    ringkas: "Pembelinya mahasiswa, harganya ditekan, dan usaha tidak pulih setelah pandemi.",
    situasi: ["Keluarga pemiliknya dulu berjualan di dekat pabrik di Bekasi. Setelah krisis moneter akhir 1990-an, mereka pindah ke Yogyakarta.", "Pembelinya berganti dari buruh pabrik menjadi pelajar dan mahasiswa, jadi harga harus murah. Pegangannya: untung tipis tidak apa-apa asal perputarannya cepat.", "Sejak pandemi usahanya tidak stabil. Warteg itu tutup pada 31 Mei 2024."],
    angka: [{ label: "Bertahan", nilai: "Lebih dari 20 tahun" }, { label: "Tutup", nilai: "31 Mei 2024" }],
    tanya: "Pembelimu hanya mau harga murah. Apa yang harus selalu kamu jaga?",
    pilihan: [
      { t: "Porsinya tetap besar", tanggapan: "Porsi besar menyenangkan pembeli, tapi pada harga murah untungnya cepat habis." },
      { t: "Jumlah porsi laku per hari dan uang cadangan", tanggapan: "Benar. Untung tipis hanya aman selama ramai. Begitu pembeli berkurang, cadangan yang menahannya.", baik: true },
      { t: "Menunya sebanyak mungkin", tanggapan: "Lauk yang tidak habis jadi biaya. Banyak pilihan perlu pembeli yang banyak juga." },
    ],
    bahas: ["Pemiliknya mengatakan banyak faktor di balik penutupan itu, jadi kita tidak bisa menunjuk satu penyebab.", "Yang bisa dipelajari: usaha dengan untung tipis bergantung penuh pada jumlah pembeli. Saat pembelinya berkurang lama, tidak ada ruang untuk bertahan."],
    pelajaran: ["Ketahui berapa porsi sehari yang membuatmu impas.", "Kalau untungnya tipis, uang cadangannya harus lebih tebal."],
    terapkan: { href: "/rencana", t: "Lihat porsi impasmu" },
    sumber: { nama: "Mojok.co", url: "https://mojok.co/liputan/ragam/sisi-gelap-bisnis-kuliner-jogja/", terbit: "6 Juni 2024" },
  },
];
