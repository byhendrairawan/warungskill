# Design system WarungSkill

Identitas: **desain B, versi tenang**. Hangat (oranye, krem, foto masakan), tapi sedikit variasi supaya rapi dan mudah dibaca sambil masak/jualan.
Token ada di `src/app/globals.css` (`@theme`), komponen di `src/components/dasar.tsx` dan `src/components/Umpan.tsx`.

## Aturan singkat

1. **Satu aksi utama (oranye) per layar.** Aksi lain: `Tombol varian="kedua"` atau `"hantu"`.
2. **Hijau hanya untuk untung/berhasil, merah hanya untuk rugi/bahaya.** Jangan pakai palet Tailwind mentah (`red-50`, `amber-900`, …).
3. **Teks:** `text-tinta` (utama), `text-teks-2` (pendukung), `text-teks-3` (keterangan). Jangan `text-tinta/NN`.
4. **Ukuran huruf minimal 12 px** (`text-caption`). Jangan `text-[11px]`.
5. **Kedalaman dari garis, bukan cahaya.** Bayangan hanya `shadow-lembut` (kartu) dan `shadow-angkat` (lapisan melayang). Tanpa bayangan oranye.
6. **Angka uang** selalu lewat `RupiahInput`/`NumInput` (menerima "15.000"), tidak pernah `<input type="number">`.
7. **Konfirmasi & kabar**: `useKonfirmasi()` dan `useToast()`, tidak pernah `confirm()`/`alert()`.

## Token

| Kelompok | Token |
| --- | --- |
| Warna merek | `brand-50/100/200/500/600/700/900` (utama `brand-600` #C94A0A) |
| Teks | `tinta` #2B1A12 · `teks-2` #60524B · `teks-3` #756861 |
| Latar | `krem` (halaman) · `kertas` (blok lembut) · `garis` (garis tipis) · putih (kartu) |
| Status | `sukses`/`sukses-50` · `peringatan`/`peringatan-50` · `bahaya`/`bahaya-50` (`untung`, `cabai-*` tetap ada untuk kode lama) |
| Huruf | `text-caption` 12 · `sm` 14 · `base` 16 · `lg` 18 · `xl` 20 · `text-angka` 24 · `text-angka-besar` 36 |
| Sudut | `rounded-xl` 12 · `rounded-2xl` 16 · `rounded-3xl` 24 · `rounded-full` |
| Bayangan | `shadow-lembut` · `shadow-angkat` |
| Jarak | kelipatan 4 px; tepi halaman 16 px; antar-kartu 12 px; antar-bagian 24 px |
| Gerak | 150 ms tekan, 250 ms muncul; otomatis mati bila "kurangi gerak" |

## Komponen

| Komponen | Kapan dipakai |
| --- | --- |
| `Tombol` | Semua tombol. `varian`: utama, kedua, hantu, bahaya. `memuat` menampilkan putaran & mengunci tombol. `href` = tautan. |
| `Kolom` | Label + isian + bantuan/galat (tersambung untuk pembaca layar). |
| `RupiahInput`, `NumInput` | Isian uang/angka format Indonesia. |
| `Segmen` | Ganti mode di dalam satu halaman (Kasir cepat / Rekap harian). |
| `Chip` | Pilihan/filter. Terpilih = oranye solid (`.chip-aktif`), sama di seluruh app, termasuk tab Jualan. |
| `Lencana` | Status kecil: Lunas, DP, NON-HALAL. |
| `Kotak` | Pesan di dalam halaman: peringatan, galat simpan, info. |
| `Kosong` | Belum ada data, dengan satu aksi. |
| `AksiJudul` | Tombol di kanan judul halaman. |
| `KartuStat` | Angka ringkasan kecil. |
| `useKonfirmasi()` | Sebelum menghapus/mencabut sesuatu. |
| `useToast()` | Kabar singkat setelah aksi ("Tersimpan", "Dihapus" + Urungkan). |
| `LembarBawah` (ui.tsx) | Filter & pilihan tambahan. |

Contoh halaman yang sudah memakai semuanya: `src/app/(app)/jualan/pengeluaran/page.tsx`.

## Supaya tidak terlihat seperti template

Yang sengaja tidak dipakai lagi (dibersihkan Desember 2026):

- **Ikon di dalam kotak berwarna.** Ikon berdiri sendiri di samping teks. Kotak berwarna hanya untuk foto, inisial, atau nomor.
- **Bulatan cahaya kabur, gradasi latar, ikon raksasa miring** di belakang kartu. Panel gelap/oranye cukup warna rata.
- **Garis warna di tepi kartu** dan legenda warna-warni. Tulis nama jenisnya.
- **Ikon bintang kilau (`Sparkles`)** untuk AI. Tulis "pakai AI" supaya jelas.
- **Grid ubin seragam** untuk daftar alat. Pakai baris daftar yang dikelompokkan menurut pekerjaan. Satu pengecualian: peluncur 8 alat di Beranda (4 kolom, ikon khas 32 px langsung di atas kartu, tanpa kotak warna).
- **Kalimat pengisi** di bawah judul. Subjudul hanya bila menambah informasi.
- **Emoji di tampilan app.** Di caption/pesan untuk pembeli paling banyak satu.
- **Klaim yang belum tentu benar** di teks siap pakai: "best seller", "tanpa pengawet", "favorit pelanggan", "bikin nagih". Contoh ulasan harus terlihat sebagai tempat kosong, bukan ulasan karangan.

## Tahan data ekstrem

Tampilan harus tetap terbaca dengan nama menu panjang, omzet ratusan juta, HP 320 px, dan huruf HP 150%.

- **Nominal tidak pernah dipotong "…"** dan tidak boleh keluar kartu. Angka besar di kotak sempit memakai `AngkaMuat` (`components/AngkaMuat.tsx`), yang mengecil sampai 12 px mengikuti lebar kotaknya. `Stat` dan `KartuStat` sudah memakainya.
- **Nama boleh pindah baris** (`line-clamp-2`, `min-w-0 flex-1`), angka di sebelahnya `shrink-0`. Jangan `truncate` kalau nama itu satu-satunya petunjuk.
- **Angka minus** lewat `rupiah()` menjadi "−Rp5.000". Dalam kalimat pakai `untungAtauRugi()`, supaya tertulis "rugi", bukan "untung" dengan angka minus.
- **Nama orang** untuk pesan WA lewat `sapaan()` ("Bu Rina" tetap "Bu Rina"), inisial lewat `hurufDepan()` (melewati emoji).
- **Foto gagal dimuat** diganti inisial lewat `useFotoGagal()`.
- **Warna toko** dipilih pemilik, jadi tulisan di atasnya memakai `teksDiAtas(warna)`.
- **Sasaran sentuh minimal 44 px** (`min-h-11`, `size-11`), termasuk label kotak centang.

## Kasir, grafik, dan data yang diingat

- **Ubin menu kasir** (`jualan/UbinMenu.tsx`): foto memenuhi bagian atas, tanpa foto diganti inisial besar. Satu ketukan = satu porsi.
- **Panel transaksi di HP** hanya menampilkan total, cara bayar, dan Selesai. Pilihan bayar dibuka seperlunya supaya menu tidak tertutup.
- **Grafik batang** (`components/GrafikHarian.tsx`): satu ukuran = satu warna, hari terpilih `brand-600`, sisanya `brand-200`. Angka hari terpilih ditulis di atas grafik; bisa digeser dengan jari atau panah keyboard.
- **Perbandingan** bulan berjalan selalu dengan tanggal yang sama di bulan lalu, bukan sebulan penuh.
- **"Perlu dikerjakan"** di Beranda hanya tampil bila ada isinya.
- **`lib/ingat.ts`**: data terakhir tiap halaman langsung tampil saat kembali, lalu disegarkan. Kunci selalu memuat id akun.
- **Transaksi** hanya ditulis lewat `kirimTransaksi`/`kirimHari` (`lib/antrean.ts`) dengan id buatan HP, supaya kiriman ulang tidak dobel.

## Ilustrasi, daftar panjang, dan layar lebar

- **Resep tanpa foto** memakai ilustrasi jenis masakannya: `public/ilustrasi/*.svg`, dibuat oleh `node scripts/ilustrasi.mjs`, dipilih lewat `ilustrasiResep()` (`lib/ilustrasi.ts`). Foto asli selalu menggantikannya. Bila isi SVG diubah, naikkan `VERSI` di `public/sw.js`.
- **Harga jual = modal + untung** digambar dengan `BilahModal`: cokelat muda untuk modal, hijau untuk untung, merah penuh bila rugi.
- **Daftar yang bisa panjang** punya kotak cari begitu isinya lebih dari satu layar, dan tampil bertahap ("Tampilkan lagi").
- **Baris isian yang sudah lengkap** tampil ringkas dan dibuka saat diketuk (bahan di HPP).
- **Layar lebar**: lihat "Tata letak layar lebar" di bawah.
- **Isian tidak boleh hilang.** Formulir panjang menyimpan draf di perangkat (`lib/draf-hpp.ts`); data dari server tidak menimpa isian yang sedang diketik; simpanan yang ditunda dikirim saat `pagehide`.
- **Menyembunyikan panel yang harus muncul di layar lebar** pakai kelas `hidden lg:block`, bukan atribut `hidden` (Tailwind memberinya `!important`).

## Tata letak layar lebar

- **Lebar halaman** diatur satu kali di `(app)/layout.tsx`: penuh di 1024, 72rem di 1280, 86rem di 1536, 108rem di 2000 ke atas (juga saat browser diperkecil). Halaman tidak memasang batas lebar sendiri.
- **Isi utama + ringkasan/isian** memakai kelas `dua-kolom`, dan kolom kanannya `kolom-kanan` (menempel saat digulir). Lebar kolom kanan sama di semua halaman: 19, 21, lalu 24rem. Di HP kolom kanan tampil lebih dulu, jadi taruh lebih dulu di kode.
- **Formulir dengan pratinjau** (promosi, label, nota, KUR): pratinjau selalu terlihat di samping isian, tidak ditumpuk.
- **Bacaan, obrolan, dan formulir pendek** memakai `halaman-sempit` pada `<main>`, supaya barisnya tidak terlalu panjang.
- **Daftar panjang** jadi 2 kolom di 1024 dan 3 kolom di layar lebih lebar. Kartu resep 2, 4, lalu 6 kolom; jumlah yang ditampilkan habis dibagi jumlah kolomnya.
- **Baris geser** (`gulir-x`) hanya untuk HP. Di layar lebar chip turun ke baris berikutnya dan kartu menjadi grid, karena tetikus tidak bisa menggesernya.
- Kartu yang bersebelahan dalam satu baris dibuat sama tinggi.
- Tab usaha dan `Segmen` tidak ditarik selebar layar (maksimal 36rem).
- Periksa di 2560, 1920, 1440, 1024, 768, 390, dan 360.

## Ikon

Dua kelompok, jangan dicampur untuk hal yang sama:

- **Ikon khas** (`components/ikon.tsx`, 33 buah) untuk nama fitur: menu bawah, Alat, menu usaha, keadaan kosong. Bentuknya dari warung (etalase bergelombang, buku kasbon, cobek, tumpeng, toples). Garis 2 di grid 24 ditambah satu bidang kunyit yang bergeser 1 satuan, seperti cetak sablon spanduk. Pakai di 18 px ke atas.
- **Lucide** untuk aksi umum: panah, tambah, tutup, cari, bagikan, dan ikon di dalam tombol.

`ikon.tsx` dibuat otomatis, jangan diubah langsung. Ubah `docs/ikon/icons.json`, lalu:

```
python3 -I .claude/skills/generate-icons/scripts/validate.py docs/ikon/icons.json --strict
node scripts/ikon-khas.mjs
```

Warna bidang diganti dari induknya lewat `--ikon-isi` (menu gelap yang tidak aktif memakai `--color-nav-isi`). Jangan pakai karakter seperti ✓ × + sebagai ikon.

## Kasbon, nota, dan pencarian

- Kasbon = baris `pesanan` berstatus selesai yang belum lunas, tidak ada tabel baru. Dari kasir selalu lewat `catatKasbon` (`lib/kasbon.ts`): utang dan jualannya dicatat bersama atau tidak sama sekali.
- Uang masuk dihitung di hari barang diambil. Pelunasan hanya mengubah `dibayar`, tidak pernah menulis penjualan.
- Ubah `dibayar` dengan syarat nilai lamanya masih sama (`.eq("dibayar", dari)`), supaya dua HP tidak mencatat pembayaran yang sama.
- Alat atau halaman baru didaftarkan di `data/alat.ts`, lengkap dengan `kata` (sebutan sehari-hari). Halaman Alat, menu Lainnya, dan Cari membacanya dari sana.
- Isi CSV dari ketikan pengguna lewat `selCsv` (`lib/csv.ts`), supaya tidak dibaca Excel sebagai rumus.

## Menyalin, galat, dan waktu

- Menyalin teks: pakai `TombolSalin` (components/Salin.tsx) atau `salinTeks()` (lib/salin.ts). Jangan panggil `navigator.clipboard` langsung: tidak ada di browser Instagram/Facebook. Tulis "Tersalin" hanya bila hasilnya `true`.
- `await db()` bisa melempar galat (sinyal putus saat kode diunduh). Bungkus dengan try/catch atau `.catch((e) => ({ error: e }))` supaya tombol tidak macet di "Menyimpan...".
- Hitung mundur: simpan jam selesai, bukan mengurangi 1 tiap detik. Browser menghentikan interval saat layar mati.
- Halaman server: gangguan database dilempar (tampil "Coba lagi"), hanya data yang benar-benar tidak ada yang memakai `notFound()`.
- Alat dengan formulir dan hasil: di layar lebar formulir di kiri dan hasil di kanan; di HP hasil digulir ke layar begitu jadi.

## Isian, kartu, dan istilah

- Isian angka memakai `NumInput`/`RupiahInput`. Titik ribuan muncul saat mengetik dan kursor tetap di tempatnya (`ketikAngka`, `letakKursor` di `lib/satuan.ts`). Jangan membuat `<input>` angka sendiri: "15.000" yang ditambah satu nol pernah terbaca 15.
- Membulatkan ke atas atau ke bawah untuk uang lewat `bulatKeAtas` (`lib/hitung.ts`), supaya sisa pecahan komputer tidak menaikkan harga satu tingkat.
- Mencari nomor WA lewat `cocokNomor` (`lib/wa.ts`): 0812, 62812, dan +62 812 dianggap sama.
- Aksi pada kartu daftar yang lebih dari dua ditaruh di bilah bawah kartu, ikon di atas teks, lebar sama. Yang menutup pekerjaan (Selesai) berwarna dan paling kanan.
- Baris daftar yang isinya bisa diubah: ketuk barisnya. Hapus ada di dalam formulir ubah, bukan di sebelah nama.
- Mengubah urutan: tombol naik/turun dengan Simpan dan Batal (`lib/urutan-menu.ts`), bukan geser jari.
- Istilah usaha (HPP, margin, balik modal, susut) memakai tombol `Istilah` dengan contoh angka. Isinya di `data/istilah.ts`.
- Membuat menu dari HPP atau rencana lewat `jadikanMenu` (`lib/jadikan-menu.ts`): nama yang sama ditawari diperbarui, tidak dibuat kembar.
- Timer masak disimpan di tingkat halaman, bukan di langkahnya, supaya tetap berjalan saat pindah langkah.
- Gangguan sinyal saat memeriksa akun tidak boleh membuat pengguna tampak keluar.

## Dua HP, satu akun, dan sinyal putus

- **Simpan baru = id dari HP.** Buat id dengan `idBaru()` sebelum percobaan pertama, kirim lewat `upsert`, ganti id hanya setelah berhasil. `insert` polos membuat catatan dobel bila jawaban server hilang di jalan.
- **Ubah = pakai syarat nilai lama.** `.eq("dibayar", lama)`, `.eq("status", "baru")`, lalu `.select("id")`. Tidak ada baris yang berubah berarti HP lain sudah mengubahnya: muat ulang dan beri tahu, jangan timpa.
- **Rekap harian hanya mengirim menu yang angkanya diubah** (`menuBerubah`).
- **Stok diubah lewat `ubahStok`** (selisih, bukan angka akhir).
- **Pesanan selesai lewat `selesaikanPesanan`, kasbon lewat `catatKasbon`.** Keduanya memakai `kirimAtauAntre`: bila sinyal putus, jualannya menunggu di antrean HP dan tidak dibatalkan.
- **Data akun gagal dimuat** ditampilkan `GalatAkun` dan dicoba lagi otomatis. Jangan mengosongkan data yang sudah tampil.
- **Isian identitas di localStorage** (KUR, nota) menyimpan `uid`, supaya tidak tampil di akun lain pada HP yang sama.
- **Laporan KUR**: bulan yang ada jualannya tapi tanpa pengeluaran memakai modal HPP sebagai taksiran, diberi tanda bintang.

## Mentor: rencana, jalur, studi kasus

- Semua hitungan rencana ada di `lib/rencana.ts`, posisi siswa di `lib/jalur.ts`, evaluasi 7 hari di `lib/evaluasi.ts`. Halaman hanya menampilkan.
- Angka rencana selalu disebut perkiraan dan ditampilkan untuk keadaan sepi, biasa, dan ramai. Tidak ada janji penghasilan.
- Tugas baru: tambah di `data/jalur-mentor.ts` dengan kunci `m-…` yang tidak pernah diganti, karena centang siswa disimpan memakai kunci itu.
- Kisah nyata wajib punya tautan sumber, diringkas dengan kalimat sendiri, tanpa nama orang. Kasus rekaan masuk `data/studi-latihan.ts` dan diberi tanda "Contoh, bukan orang sungguhan".
- Data usaha untuk Mentor AI dirangkai di `lib/konteks-mentor.ts` (paling banyak 2.500 huruf) dan diperlakukan server sebagai data, bukan perintah.
