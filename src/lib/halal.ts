// Asisten halal self-declare: menandai bahan berisiko di resep & nama produk.
// Ini alat bantu cek awal, bukan fatwa. Keputusan akhir tetap lewat Pendamping PPH & BPJPH.
// Dasar: kriteria SEHATI 2026 (Kepkaban BPJPH No. 146/2025), Fatwa MUI No. 44/2020 soal penamaan produk.

export type Tingkat = "tidak-boleh" | "kritis" | "periksa" | "aman";

export type HasilBahan = {
  nama: string;
  tingkat: Tingkat;
  alasan: string;
  saran?: string;
};

type Aturan = { pola: RegExp; tingkat: Tingkat; alasan: string; saran?: string };

/** Huruf kecil, tanpa tanda baca, spasi tunggal: supaya pencocokan kata utuh konsisten. */
export const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const kata = (...k: string[]) => new RegExp(`\\b(?:${k.join("|")})\\b`);

// Urutan penting: aturan pertama yang cocok yang dipakai. Yang paling berat ditaruh di atas.
const ATURAN: Aturan[] = [
  // ===== Pengecualian halal yang namanya mirip =====
  { pola: kata("bir pletok"), tingkat: "aman", alasan: "Minuman rempah Betawi tanpa alkohol." },
  { pola: /^telur( ayam| bebek| puyuh| ayam kampung)?( segar)?$/, tingkat: "aman", alasan: "Telur segar tidak kritis." },
  { pola: kata("daging buah", "daging kelapa", "rempah kaldu"), tingkat: "aman", alasan: "Bahan nabati segar: tidak kritis." },

  // ===== Haram / tidak bisa disertifikasi =====
  {
    pola: kata("babi", "pork", "bacon", "ham", "lard", "char siu", "chasio", "cha sio", "samcan", "samchan", "b2", "bak kut", "khinzir", "pancetta", "prosciutto", "salami", "pepperoni"),
    tingkat: "tidak-boleh",
    alasan: "Babi dan semua turunannya haram.",
    saran: "Ganti ayam atau sapi dari pemasok bersertifikat halal.",
  },
  { pola: kata("non halal", "nonhalal"), tingkat: "tidak-boleh", alasan: "Ditandai sendiri sebagai bahan non-halal." },
  { pola: kata("lemak hewan babi", "minyak babi", "gelatin babi", "porcine"), tingkat: "tidak-boleh", alasan: "Turunan babi haram.", saran: "Pakai minyak nabati atau gelatin sapi berlogo halal." },
  { pola: kata("angciu", "ang ciu", "arak", "ciu", "shaoxing", "hua tiao", "huatiao"), tingkat: "tidak-boleh", alasan: "Arak masak termasuk khamr.", saran: "Ganti air jahe + sedikit kecap asin berlogo halal, atau kaldu." },
  { pola: kata("mirin"), tingkat: "tidak-boleh", alasan: "Mirin asli mengandung alkohol dari fermentasi beras.", saran: "Ganti campuran 1 sdm gula + 1 sdm air + sedikit cuka beras, atau bumbu \"mirin-style\" yang sudah berlogo halal." },
  { pola: kata("sake", "soju", "makgeolli"), tingkat: "tidak-boleh", alasan: "Minuman beralkohol (khamr).", saran: "Ganti air jahe atau kaldu." },
  { pola: kata("wine", "red wine", "white wine", "anggur merah masak", "marsala", "sherry", "port wine"), tingkat: "tidak-boleh", alasan: "Wine termasuk khamr.", saran: "Ganti jus anggur + sedikit cuka, atau kaldu." },
  {
    pola: kata("rum", "rhum", "brandy", "vodka", "whisky", "whiskey", "cognac", "kirsch", "liqueur", "liquor", "baileys", "kahlua", "tequila", "gin", "tuak", "beer", "bir", "alkohol", "alcohol", "etanol"),
    tingkat: "tidak-boleh",
    alasan: "Minuman beralkohol (khamr). Perisa/essence yang namanya mengarah ke khamr (mis. perisa rum) juga tidak bisa disertifikasi.",
    saran: "Ganti ekstrak vanili berlogo halal, kulit jeruk parut, atau kopi.",
  },
  { pola: kata("darah", "saren", "marus", "dideh"), tingkat: "tidak-boleh", alasan: "Darah haram dimakan.", saran: "Hilangkan dari resep." },
  { pola: kata("anjing", "kodok", "katak", "swike", "biawak", "ular", "kelelawar", "paniki"), tingkat: "tidak-boleh", alasan: "Hewan yang tidak halal dikonsumsi.", saran: "Ganti ayam, sapi, atau ikan." },

  // ===== Bahan kritis yang sering terlewat (perlu logo halal) =====
  { pola: kata("gelatin", "gelatine", "kolagen", "collagen", "marshmallow", "gummy"), tingkat: "kritis", alasan: "Gelatin bisa berasal dari babi.", saran: "Pakai gelatin sapi berlogo halal, atau ganti agar-agar." },
  {
    pola: kata("keju", "cheese", "cheddar", "mozzarella", "parmesan", "cream cheese", "mascarpone", "ricotta", "whey", "rennet"),
    tingkat: "kritis",
    alasan: "Keju dibuat dengan enzim rennet yang bisa berasal dari hewan tidak halal.",
    saran: "Pilih merek berlogo halal dan catat nomor sertifikatnya.",
  },
  {
    pola: kata("mentega", "butter", "margarin", "margarine", "shortening", "lemak", "creamer", "whip", "whipped", "whipping", "krim", "cream", "puff pastry", "croissant"),
    tingkat: "kritis",
    alasan: "Lemak & krim olahan bisa memakai lemak hewan atau pengemulsi dari hewan.",
    saran: "Pilih merek berlogo halal.",
  },
  {
    pola: kata("sp", "tbm", "ovalet", "emulsifier", "pengemulsi", "pengembang", "baking powder", "soda kue", "ragi", "yeast", "bread improver", "pelembut"),
    tingkat: "kritis",
    alasan: "Bahan tambahan kue sering memakai pengemulsi (E471 dll.) yang bisa dari lemak hewan.",
    saran: "Pilih merek berlogo halal.",
  },
  {
    pola: kata("vanili", "vanilla", "essence", "esens", "perisa", "flavour", "flavor", "pasta pandan", "pewarna", "carmine", "karmin", "sirup", "syrup"),
    tingkat: "kritis",
    alasan: "Perisa cair & pewarna bisa memakai pelarut alkohol atau pewarna dari serangga (karmin).",
    saran: "Pilih yang berlogo halal; untuk vanili, bubuk lebih aman dari ekstrak cair.",
  },
  {
    pola: kata("kecap", "saus", "sauce", "gochujang", "doenjang", "miso", "teriyaki", "tauco", "mayones", "mayo", "mayonnaise", "petis", "terasi", "fish sauce", "kaldu", "penyedap", "msg", "bumbu", "bubuk kari", "tom yum", "tomyum", "selai", "pasta tomyum", "mustard"),
    tingkat: "kritis",
    alasan: "Saus & bumbu jadi, terutama produk impor Jepang/Korea/Cina, bisa mengandung arak, mirin, atau kaldu hewan.",
    saran: "Pilih merek berlogo halal dan catat nomor sertifikatnya.",
  },
  { pola: kata("kulit lumpia", "kulit dimsum", "kulit pangsit", "kulit siomay", "kulit risol"), tingkat: "kritis", alasan: "Produk olahan/kemasan: untuk self-declare, bahan olahan harus sudah bersertifikat halal.", saran: "Pastikan ada logo halal di kemasan dan catat nomor sertifikatnya." },
  {
    pola: kata("sosis", "sausage", "bakso", "meatball", "nugget", "kornet", "corned", "smoked beef", "beef bacon", "daging asap", "dendeng", "abon", "otak otak", "siomay", "dimsum", "crab stick", "surimi"),
    tingkat: "kritis",
    alasan: "Olahan daging/ikan: asal daging & bahan pengikatnya harus jelas halal.",
    saran: "Beli yang berlogo halal, atau buat sendiri dari daging bersertifikat halal.",
  },
  {
    pola: kata("ikan", "udang", "cumi", "kerang", "kepiting", "rajungan", "teri", "tenggiri", "lele", "nila", "bandeng", "tongkol", "tuna", "salmon", "kakap", "gurame"),
    tingkat: "aman",
    alasan: "Hasil laut & ikan segar tidak kritis. Kalau dibeli sudah digiling/berbumbu, tanyakan bahan tambahannya.",
  },
  {
    pola: kata("ayam", "chicken", "sapi", "beef", "daging", "kambing", "domba", "bebek", "itik", "entok", "kalkun", "puyuh daging", "ati", "ampela", "usus", "ceker", "kikil", "babat", "iso", "paru", "iga", "tetelan", "buntut", "tulang", "sumsum", "kulit ayam", "fillet"),
    tingkat: "kritis",
    alasan: "Hewan sembelihan wajib dari RPH/RPU atau pemasok yang sudah bersertifikat halal. Daging giling: pakai jasa giling bersertifikat halal atau giling sendiri.",
    saran: "Minta nomor sertifikat halal RPH/RPU atau pemasok, simpan bukti belinya.",
  },
  {
    pola: kata("cokelat", "coklat", "chocolate", "kakao", "cocoa", "meses", "compound", "susu", "milk", "skm", "yoghurt", "yogurt", "keju", "es krim", "ice cream", "matcha", "teh thai", "thai tea", "boba", "pearl", "jelly", "nata", "biskuit", "wafer", "roti", "bread", "tortilla", "kulit", "pastry", "mie", "mi", "bihun", "kwetiau", "makaroni", "pasta kering", "spaghetti", "tteok", "kerupuk", "tepung", "terigu", "tapioka", "aci", "maizena", "panir", "agar", "jeli", "santan instan", "santan kemasan", "kopi", "teh", "minuman", "soda", "cola", "tahu", "tempe", "oncom", "cincau", "tape", "gula halus", "minyak", "cuka", "instan", "kaleng", "sagu", "sereal", "cornflakes", "oat", "granola", "nori", "bubuk rasa", "cendol jadi"),
    tingkat: "kritis",
    alasan: "Produk olahan/kemasan: untuk self-declare, bahan olahan harus sudah bersertifikat halal.",
    saran: "Pastikan ada logo halal di kemasan dan catat nomor sertifikatnya.",
  },

  // ===== Bahan alami yang tidak kritis (daftar positif) =====
  {
    pola: kata("air", "es batu", "garam", "gula pasir", "gula merah", "gula jawa", "gula aren", "gula kelapa", "madu", "telur", "beras", "ketan", "nasi", "ebi"),
    tingkat: "aman",
    alasan: "Bahan alami tidak kritis.",
  },
  {
    pola: kata(
      "bawang", "cabai", "cabe", "jahe", "kunyit", "kencur", "lengkuas", "serai", "sereh", "daun", "seledri", "kemangi", "merica", "lada", "ketumbar", "jinten", "pala", "cengkih", "cengkeh", "kayu manis", "bunga lawang", "kapulaga", "kemiri", "asam jawa", "jeruk", "lemon", "nipis", "limau",
      "kol", "kubis", "wortel", "tauge", "timun", "mentimun", "tomat", "selada", "kentang", "singkong", "ubi", "talas", "kimpul", "labu", "jagung", "terong", "buncis", "kacang", "kedelai", "bayam", "kangkung", "sawi", "brokoli", "jamur", "pepaya", "nanas", "mangga", "pisang", "stroberi", "alpukat", "nangka", "durian", "kelapa", "melon", "semangka", "anggur", "apel", "jambu", "bengkuang", "buah", "sayur", "rempah", "wijen", "lawang", "rosela", "pandan", "pete", "jengkol",
      "jintan", "adas", "herba kering", "oregano", "parsley", "thyme", "kenari", "walnut", "kismis", "chia", "paprika", "zukini", "asparagus", "rebung", "petai", "lobak", "blueberry", "kiwi", "sirsak", "keluwak", "kecombrang", "belimbing", "kolang kaling",
    ),
    tingkat: "aman",
    alasan: "Bahan nabati segar/kering tanpa campuran: tidak kritis.",
  },
];

/** Bahan non-makanan (kemasan, gas) tidak perlu dicek. */
const BUKAN_PANGAN = kata("plastik", "mika", "thinwall", "box", "dus", "kardus", "cup", "sedotan", "stiker", "tusuk", "sendok", "garpu", "kertas makanan", "food wrap", "paper bag", "paper cup", "mangkuk kertas", "styrofoam", "gas", "elpiji", "lpg", "listrik", "karet", "tali rafia", "pouch");

export function cekBahan(nama: string): HasilBahan {
  const n = normal(nama);
  for (const a of ATURAN) {
    if (a.pola.test(n)) return { nama, tingkat: a.tingkat, alasan: a.alasan, saran: a.saran };
  }
  return {
    nama,
    tingkat: "periksa",
    alasan: "Belum dikenali. Kalau ini bahan olahan/kemasan, pastikan berlogo halal.",
    saran: "Cek logo halal di kemasan atau tanyakan ke penjual.",
  };
}

export const bukanPangan = (nama: string) => BUKAN_PANGAN.test(normal(nama));

// Fatwa MUI 44/2020: nama produk tidak boleh mengarah ke kekufuran/kebatilan atau ke barang haram.
const NAMA_TERLARANG: { pola: RegExp; alasan: string; saran: string }[] = [
  { pola: kata("setan", "syaitan", "iblis", "neraka", "jahanam", "pocong", "kuntilanak", "tuyul", "genderuwo", "sundel", "vampir", "drakula"), alasan: "Nama yang mengarah ke setan/kebatilan tidak bisa disertifikasi halal.", saran: "Ganti nama yang menggambarkan rasa, mis. \"Mie Pedas Level 5\" atau \"Mie Nyonyor\"." },
  { pola: kata("babi", "pork", "bacon", "ham", "lard"), alasan: "Nama produk tidak boleh memakai nama/turunan babi.", saran: "Pakai nama bahan aslinya, mis. \"Beef Slice\" atau \"Ayam Asap\"." },
  { pola: kata("rum", "rhum", "wine", "beer", "bir", "sake", "soju", "vodka", "whisky", "brandy", "tequila", "mojito", "margarita", "sangria", "cocktail", "koktail", "arak", "tuak"), alasan: "Nama yang mengarah ke minuman beralkohol tidak bisa disertifikasi halal.", saran: "Ganti nama rasa, mis. \"Mint Lime Soda\" atau \"Raisin Ball\"." },
  { pola: kata("seksi", "sexy", "porno", "erotis", "bugil"), alasan: "Nama yang mengarah ke hal tidak senonoh tidak bisa disertifikasi halal.", saran: "Ganti nama yang menggambarkan rasa atau bentuk." },
];

export function cekNamaProduk(nama: string): { boleh: boolean; alasan?: string; saran?: string } {
  const n = normal(nama);
  if (kata("bir pletok").test(n)) return { boleh: true };
  for (const x of NAMA_TERLARANG) if (x.pola.test(n)) return { boleh: false, alasan: x.alasan, saran: x.saran };
  return { boleh: true };
}

export type HasilCek = {
  bahan: HasilBahan[];
  jumlah: Record<Tingkat, number>;
  nama: ReturnType<typeof cekNamaProduk>;
  /** "siap": tidak ada penghalang; "lengkapi": ada bahan kritis yang perlu bukti halal; "tidak": ada bahan/nama yang menghalangi */
  status: "siap" | "lengkapi" | "tidak";
};

export function cekResep(namaProduk: string, namaBahan: string[]): HasilCek {
  const unik = [...new Set(namaBahan.map((b) => b.trim()).filter(Boolean))].filter((b) => !bukanPangan(b));
  const urut: Record<Tingkat, number> = { "tidak-boleh": 0, kritis: 1, periksa: 2, aman: 3 };
  const bahan = unik.map(cekBahan).sort((a, b) => urut[a.tingkat] - urut[b.tingkat]);
  const jumlah: Record<Tingkat, number> = { "tidak-boleh": 0, kritis: 0, periksa: 0, aman: 0 };
  bahan.forEach((b) => jumlah[b.tingkat]++);
  const nama = cekNamaProduk(namaProduk);
  const status = jumlah["tidak-boleh"] > 0 || !nama.boleh ? "tidak" : jumlah.kritis + jumlah.periksa > 0 ? "lengkapi" : "siap";
  return { bahan, jumlah, nama, status };
}

/** Pecah daftar bahan yang ditempel bebas (per baris atau dipisah koma) jadi nama-nama bahan. */
export function pecahDaftar(teks: string): string[] {
  return teks
    .split(/[\n,;]+/)
    .map((s) =>
      s
        .replace(/^\s*[-*•\d.)]+\s*/, "") // nomor/bullet di depan
        .replace(/\b\d+([.,]\d+)?\s*(kg|g|gr|gram|ml|l|liter|sdm|sdt|butir|buah|lembar|pcs|siung|batang|ruas|ikat|bungkus|sachet|gelas|cup)\b\.?/gi, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((s) => s.length > 1)
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .slice(0, 80);
}

/** Teks daftar bahan untuk diisi ke SIHALAL (nama bahan, merek, produsen, nomor sertifikat halal). */
export function teksDaftarBahan(namaProduk: string, bahan: HasilBahan[], catatan: Record<string, string>): string {
  const baris = bahan.map((b, i) => {
    const c = catatan[b.nama]?.trim();
    const ket = b.tingkat === "aman" ? "bahan alami/tidak kritis" : c || "merek & no. sertifikat halal: ...";
    return `${i + 1}. ${b.nama} — ${ket}`;
  });
  return [`Daftar bahan: ${namaProduk || "Produk"}`, ...baris].join("\n");
}

export const LABEL_TINGKAT: Record<Tingkat, { teks: string; kelas: string }> = {
  "tidak-boleh": { teks: "Tidak boleh", kelas: "bg-bahaya-50 text-bahaya ring-bahaya/20" },
  kritis: { teks: "Perlu logo halal", kelas: "bg-peringatan-50 text-peringatan ring-peringatan/20" },
  periksa: { teks: "Periksa", kelas: "bg-kertas text-teks-2 ring-garis" },
  aman: { teks: "Aman", kelas: "bg-sukses-50 text-sukses ring-sukses/20" },
};

// Kriteria SEHATI 2026 (Kepkaban BPJPH 146/2025), ditulis ulang dengan bahasa sederhana.
export const SYARAT_SELF_DECLARE: { grup: string; isi: { id: string; t: string; d?: string }[] }[] = [
  {
    grup: "Usaha",
    isi: [
      { id: "nib", t: "Punya NIB skala usaha mikro atau kecil", d: "Daftar gratis di oss.go.id. Pilih KBLI usaha makanan/minuman yang sesuai." },
      { id: "omzet", t: "Omzet setahun paling banyak Rp15 miliar", d: "Cukup dengan surat pernyataan mandiri." },
      { id: "lokasi", t: "Maksimal 1 dapur produksi dan 1 outlet" },
      { id: "alat", t: "Alat produksi sederhana, manual atau semi-otomatis", d: "Skala rumahan, bukan pabrik." },
    ],
  },
  {
    grup: "Bahan",
    isi: [
      { id: "bahan-halal", t: "Semua bahan sudah dipastikan halal", d: "Bahan olahan/kemasan berlogo halal; bahan segar alami tidak kritis." },
      { id: "sembelihan", t: "Daging/ayam dari RPH/RPU atau pemasok bersertifikat halal", d: "Daging giling: pakai jasa giling bersertifikat halal atau giling sendiri." },
      { id: "berbahaya", t: "Tidak memakai bahan berbahaya", d: "Mis. boraks, formalin, rhodamin B, methanyl yellow." },
    ],
  },
  {
    grup: "Proses",
    isi: [
      { id: "proses", t: "Proses produksi sederhana" },
      { id: "pisah", t: "Tempat & alat terpisah dari produk tidak halal", d: "Tidak bersinggungan dengan bahan haram sama sekali." },
      { id: "awet", t: "Pengawetan sederhana, maksimal 1 cara", d: "Mis. hanya dibekukan, atau hanya dikeringkan." },
      { id: "nama", t: "Nama produk tidak mengarah ke hal haram/kebatilan", d: "Mis. tidak memakai kata setan, rum, wine, babi." },
    ],
  },
  {
    grup: "Dokumen di SIHALAL",
    isi: [
      { id: "penyelia", t: "Tunjuk Penyelia Halal", d: "Boleh pemilik usaha sendiri, beragama Islam." },
      { id: "daftar-bahan", t: "Daftar bahan + merek & nomor sertifikat halalnya", d: "Bisa disalin dari WarungSkill di atas." },
      { id: "alur", t: "Alur proses pembuatan produk", d: "Bisa pakai langkah resep." },
      { id: "foto", t: "Nama & foto produk" },
      { id: "sjph", t: "Manual SJPH (Sistem Jaminan Produk Halal)", d: "Templatnya tersedia di SIHALAL; Pendamping PPH bisa bantu." },
      { id: "ikrar", t: "Surat permohonan, pernyataan self-declare & ikrar halal", d: "Diisi online di SIHALAL." },
    ],
  },
];

export const LANGKAH_SIHALAL = [
  { t: "Urus NIB di OSS", d: "oss.go.id — gratis, pilih skala mikro/kecil.", url: "https://oss.go.id" },
  { t: "Buat akun di SIHALAL", d: "ptsp.halal.go.id — daftar sebagai pelaku usaha memakai NIB.", url: "https://ptsp.halal.go.id" },
  { t: "Ajukan lewat jalur Pernyataan Pelaku Usaha (self-declare)", d: "Pilih program SEHATI (gratis) bila kuota tersedia. BPJPH membuka 1,35 juta kuota untuk 2026." },
  { t: "Pilih Pendamping PPH", d: "Pendamping memverifikasi bahan & proses di dapurmu. Layanannya gratis di program SEHATI." },
  { t: "Isi data produk, bahan & proses", d: "Tempel daftar bahan yang sudah kamu lengkapi di sini." },
  { t: "Tunggu verifikasi, sidang Komite Fatwa, lalu unduh sertifikat", d: "Status bisa dipantau di SIHALAL. Setelah terbit, pasang logo halal resmi di kemasan." },
];
