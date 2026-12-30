// Latihan hitungan: contoh rekaan (bukan orang sungguhan) dengan angka dari resep dan harga bahan bawaan app.
// Mengimpor data resep lengkap, jadi hanya boleh dipakai di komponen server.
import { cariResep } from "@/data/katalog";
import { KISAH_NYATA, type Kasus } from "@/data/studi-kasus";
import { hargaOjol, untungDiOjol } from "@/lib/harga";
import { angka, hitungResep, rupiah, untungAtauRugi } from "@/lib/hitung";

function ambil(slug: string) {
  const r = cariResep(slug);
  if (!r) throw new Error(`Resep latihan tidak ada: ${slug}`);
  // Dibulatkan ke 100 supaya mudah dihitung ulang di kertas
  return { r, m: Math.round(hitungResep(r).hppPerPorsi / 100) * 100 };
}
const ribu = (n: number) => rupiah(Math.round(n / 100) * 100);

const risol = ambil("risol-mayo-sosis");
const puding = ambil("puding-cokelat");
const nasgor = ambil("nasi-goreng-kampung");
const geprek = ambil("ayam-geprek-sambal-original");

const A = { murah: 4000, laku: 100, naik: 5000, lakuNaik: 70 };
const uMurah = A.laku * (A.murah - risol.m), uNaik = A.lakuNaik * (A.naik - risol.m);

const B = { harga: 7500, masak: 40, laku: 25, pas: 28 };
const uSisa = (masak: number) => B.laku * (B.harga - puding.m) - (masak - B.laku) * puding.m;

const C = { harga: 13000, komisi: 20, diskon: 20 };
const cLangsung = C.harga - nasgor.m;
const cOjol = untungDiOjol({ hpp: nasgor.m, harga: C.harga, komisi: C.komisi });
const cPromo = untungDiOjol({ hpp: nasgor.m, harga: C.harga * (1 - C.diskon / 100), komisi: C.komisi });
const cBenar = hargaOjol({ hpp: nasgor.m, untung: cLangsung, komisi: C.komisi });

const D = { pesan: 150 };
const dMasak = Math.ceil(D.pesan / geprek.r.hasil), dJam = (dMasak * geprek.r.durasiMenit) / 60;

export const LATIHAN: Kasus[] = [
  {
    slug: "latihan-ramai-tapi-tipis", jenis: "latihan", judul: "Seratus risol sehari, uangnya ke mana?", usaha: "Contoh: penjual risol mayo", topik: "Harga jual",
    ringkas: "Ramai karena murah, tapi untungnya kalah dari yang jual lebih sedikit.",
    situasi: [`Penjual ini menjual risol mayo ${rupiah(A.murah)}, lebih murah dari pasaran, dan laku ${A.laku} buah sehari.`, "Ia bekerja dari subuh. Akhir bulan uangnya hampir tidak bertambah."],
    angka: [{ label: "Modal per risol", nilai: rupiah(risol.m) }, { label: "Harga jual", nilai: rupiah(A.murah) }, { label: "Laku sehari", nilai: `${A.laku} buah` }, { label: "Untung sehari", nilai: rupiah(uMurah) }],
    tanya: `Kalau harganya naik jadi ${rupiah(A.naik)} dan pembelinya berkurang jadi ${A.lakuNaik} buah, untungnya bagaimana?`,
    pilihan: [
      { t: "Turun, karena yang laku berkurang", tanggapan: "Coba kalikan dulu. Yang dihitung untung per risol dikali jumlah laku, bukan jumlah lakunya saja." },
      { t: "Naik, dan kerjanya lebih ringan", tanggapan: `Benar. ${A.lakuNaik} × ${rupiah(A.naik - risol.m)} = ${rupiah(uNaik)}, dengan ${A.laku - A.lakuNaik} risol lebih sedikit.`, baik: true },
      { t: "Sama saja", tanggapan: `Tidak sama. Untung per risol naik dari ${rupiah(A.murah - risol.m)} jadi ${rupiah(A.naik - risol.m)}.` },
    ],
    bahas: [`Harga lama: ${A.laku} × ${rupiah(A.murah - risol.m)} = ${rupiah(uMurah)} sehari.`, `Harga baru: ${A.lakuNaik} × ${rupiah(A.naik - risol.m)} = ${rupiah(uNaik)} sehari.`, "Jumlah pembeli yang hilang di dunia nyata bisa lebih banyak atau lebih sedikit. Karena itu naikkan harga di satu tempat dulu, catat seminggu, lalu putuskan."],
    pelajaran: ["Bandingkan untung sehari, bukan jumlah yang laku.", "Harga termurah hanya cocok bila modalmu juga paling rendah."],
    terapkan: { href: "/rencana", t: "Coba dengan harga menumu" },
  },
  {
    slug: "latihan-sisa-tiap-hari", jenis: "latihan", judul: "Puding sisa lima belas cup", usaha: "Contoh: penjual puding di lapak", topik: "Sisa jualan",
    ringkas: "Untung per cup besar, tapi habis dimakan sisa yang dibuang.",
    situasi: [`Tiap hari ia membuat ${B.masak} cup puding dan menjualnya ${rupiah(B.harga)}.`, `Rata-rata laku ${B.laku}. Sisanya dibagikan atau dibuang.`],
    angka: [{ label: "Modal per cup", nilai: rupiah(puding.m) }, { label: "Dibuat", nilai: `${B.masak} cup` }, { label: "Laku", nilai: `${B.laku} cup` }, { label: "Untung sehari", nilai: ribu(uSisa(B.masak)), ket: "setelah dikurangi modal sisa" }],
    tanya: "Langkah mana yang paling cepat menambah untung?",
    pilihan: [
      { t: `Buat ${B.pas} cup saja`, tanggapan: `Benar. Untungnya jadi ${ribu(uSisa(B.pas))} walaupun yang laku tetap ${B.laku}.`, baik: true },
      { t: "Buat 60 cup supaya terlihat ramai", tanggapan: "Kalau yang laku tetap, tiap cup tambahan menjadi rugi sebesar modalnya." },
      { t: "Jual rugi semua yang tersisa di sore hari", tanggapan: "Sesekali boleh, asal masih segar. Kalau tiap sore, pembeli akan menunggu harga murah." },
    ],
    bahas: [`Uang dari yang laku: ${B.laku} × ${rupiah(B.harga - puding.m)} = ${rupiah(B.laku * (B.harga - puding.m))}.`, `Modal yang terbuang: ${B.masak - B.laku} × ${rupiah(puding.m)} = ${rupiah((B.masak - B.laku) * puding.m)}.`, "Patokan mudah: masak sebanyak rata-rata laku seminggu terakhir ditambah sekitar 10%. Kalau habis tiga hari berturut-turut, baru tambah."],
    pelajaran: ["Sisa adalah biaya. Catat jumlahnya tiap hari.", "Kehabisan sesekali lebih murah daripada sisa setiap hari."],
    terapkan: { href: "/jualan/laporan", t: "Lihat rata-rata lakumu" },
  },
  {
    slug: "latihan-harga-ojol", jenis: "latihan", judul: "Ramai di aplikasi, untungnya hilang", usaha: "Contoh: penjual nasi goreng", topik: "Ojol",
    ringkas: "Harga di aplikasi disamakan dengan harga warung, lalu ikut promo.",
    situasi: [`Nasi gorengnya ${rupiah(C.harga)} di warung. Di aplikasi harganya sama, padahal ada komisi ${C.komisi}%.`, `Supaya ramai, ia ikut promo diskon ${C.diskon}% yang ditanggung sendiri.`],
    angka: [{ label: "Modal per porsi", nilai: rupiah(nasgor.m) }, { label: "Untung di warung", nilai: rupiah(cLangsung) }, { label: "Untung di aplikasi", nilai: rupiah(cOjol) }, { label: "Saat ikut promo", nilai: untungAtauRugi(cPromo).replace("±", "") }],
    tanya: "Apa yang sebaiknya dibereskan lebih dulu?",
    pilihan: [
      { t: "Tambah promo supaya pesanan makin banyak", tanggapan: "Makin banyak pesanan dengan untung sekecil itu, makin besar capeknya." },
      { t: "Buat harga khusus aplikasi", tanggapan: `Benar. Supaya untungnya sama dengan di warung, harga di aplikasi sekitar ${rupiah(cBenar.harga)}.`, baik: true },
      { t: "Keluar dari aplikasi", tanggapan: "Belum perlu. Perbaiki harganya dulu, lalu nilai lagi setelah sebulan." },
    ],
    bahas: [`Komisi dipotong dari harga jual, bukan dari untung. ${C.komisi}% dari ${rupiah(C.harga)} adalah ${rupiah((C.harga * C.komisi) / 100)}.`, "Besar komisi bisa berbeda tiap aplikasi, kota, dan program. Lihat angka di akun mitramu, lalu hitung lagi."],
    pelajaran: ["Hitung harga aplikasi terpisah dari harga warung.", "Sebelum ikut promo, hitung untung setelah komisi dan diskon."],
    terapkan: { href: `/alat/harga-jual?nama=${encodeURIComponent(nasgor.r.nama)}&hpp=${nasgor.m}&jual=${C.harga}`, t: "Hitung harga ojol" },
  },
  {
    slug: "latihan-po-kebanyakan", jenis: "latihan", judul: "Pesanan 150 porsi untuk besok", usaha: "Contoh: penjual ayam geprek rumahan", topik: "Pesanan besar",
    ringkas: "Rezeki besar yang bisa berubah jadi rugi dan nama buruk.",
    situasi: [`Seorang kenalan memesan ${D.pesan} ayam geprek untuk besok siang. Belum ada DP.`, `Dapurnya sanggup ${geprek.r.hasil} porsi sekali masak, sekitar ${angka(geprek.r.durasiMenit)} menit.`],
    angka: [{ label: "Perlu masak", nilai: `${dMasak} kali` }, { label: "Lama masak", nilai: `±${angka(dJam)} jam`, ket: "bila satu per satu dan sendirian" }, { label: "Belanja di muka", nilai: rupiah(D.pesan * geprek.m) }],
    tanya: "Apa jawabanmu?",
    pilihan: [
      { t: "Terima semua, rezeki jangan ditolak", tanggapan: `Waktunya tidak cukup. Kalau batal atau terlambat, uang belanja ${rupiah(D.pesan * geprek.m)} kamu yang menanggung.` },
      { t: "Terima sebagian yang sanggup, minta DP 50%", tanggapan: "Benar. Sebutkan jumlah yang sanggup kamu kirim tepat waktu, lalu belanja setelah DP masuk.", baik: true },
      { t: "Tolak langsung", tanggapan: "Aman, tapi kamu kehilangan calon langganan. Tawarkan jumlah atau tanggal yang kamu sanggupi." },
    ],
    bahas: ["Lama masak bisa dipersingkat bila ada bantuan, dua kompor, atau sebagian disiapkan malam sebelumnya. Hitung dengan keadaan dapurmu.", "Tulis jumlah pesanan paling banyak per hari dan syarat DP sebelum ada yang bertanya."],
    pelajaran: ["Ketahui jumlah porsi yang sanggup kamu buat sehari.", "Pesanan besar selalu pakai DP dan tanggal yang tertulis."],
    terapkan: { href: "/jualan/pesanan", t: "Atur pesanan dan DP" },
  },
];

export const SEMUA_KASUS: Kasus[] = [...KISAH_NYATA, ...LATIHAN];
