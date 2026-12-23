// Seri ayam geprek: ayam, tepung, dan nasinya sama, yang berbeda sambalnya.
// `bahan` (untuk HPP) dan `bahanAsli` (takaran per bagian untuk memasak) disusun dari satu daftar supaya tidak pernah berbeda.
import { BAHAN_MAP } from "./bahan";
import type { Resep } from "./kategori";
import { buat } from "./resep-util";

/** [kunci bahan, jumlah untuk 10 porsi, keterangan]. Kunci null untuk air, yang tidak dihitung biayanya. */
type Baris = [key: string | null, jumlah: number, ket: string];
type Bagian = [judul: string, isi: Baris[]];

const AYAM: Bagian[] = [
  ["Ayam dan bumbu marinasi", [
    ["ayam-potong", 1000, "ayam bertulang, dipotong ±100 gram per porsi"],
    ["bawang-putih", 20, "bawang putih, haluskan (±5 siung)"],
    ["garam", 8, "garam (±1 1/2 sdt)"],
    ["kaldu-bubuk", 4, "kaldu bubuk"],
    ["merica", 2, "merica bubuk"],
  ]],
  ["Tepung balutan", [
    ["terigu", 300, "tepung terigu"],
    ["maizena", 50, "tepung maizena"],
    ["garam", 4, "garam"],
    ["baking-powder", 3, "baking powder"],
  ]],
  ["Celupan", [
    ["telur", 1, "telur, kocok"],
    [null, 250, "ml air es"],
  ]],
  ["Menggoreng ayam", [["minyak", 300, "minyak yang habis terpakai (siapkan 1 liter di wajan)"]]],
];
const PELENGKAP: Bagian = ["Nasi dan lalapan", [
  ["beras", 750, "beras"],
  [null, 900, "ml air untuk menanak"],
  ["timun", 100, "timun, iris"],
]];

const LANGKAH_AYAM = [
  "Cuci beras, lalu tanak dengan 900 ml air di rice cooker. @30",
  "Kerat bagian ayam yang tebal sampai dekat tulang. Balur bumbu marinasi, diamkan minimal 30 menit di kulkas. @30",
  "Campur semua bahan tepung balutan. Ambil 5 sdm, aduk dengan telur dan air es sampai licin untuk celupan.",
  "Gulingkan ayam di tepung kering, celup ke adonan basah, lalu gulingkan lagi di tepung sambil dicubit-cubit sampai keriting. Kibaskan sisa tepungnya.",
  "Panaskan 1 liter minyak sampai 170°C. Goreng 5 potong sekali masuk dengan api sedang, 12 sampai 15 menit, sampai cokelat keemasan. Ulangi untuk sisanya. Cek potongan paling tebal: cairannya bening dan suhu dalamnya minimal 74°C. @30",
];
const TIPS_AYAM = [
  "Kalau tidak punya termometer, celupkan ujung sumpit kayu. Minyak siap saat muncul gelembung kecil yang stabil di sekelilingnya.",
  "Saring sisa minyak setelah dingin, pakai paling banyak 3 kali goreng. Buang kalau sudah gelap, berbusa, atau berbau.",
];

type Varian = {
  slug: string; nama: string; emoji: string; deskripsi: string; hargaJual: number; hargaPasar: [number, number];
  sambal: Baris[]; topping?: Bagian; langkah: string[]; tips: string[]; alat?: string[];
};

function susun(v: Varian): Parameters<typeof buat>[0][number] {
  const bagian: Bagian[] = [...AYAM, ["Sambal", v.sambal], ...(v.topping ? [v.topping] : []), PELENGKAP];
  const jumlah = new Map<string, number>();
  for (const [, isi] of bagian) for (const [k, q] of isi) if (k) jumlah.set(k, (jumlah.get(k) ?? 0) + q);
  const langkah = [...LANGKAH_AYAM, ...v.langkah];
  const menit = langkah.reduce((n, l) => n + Number(l.match(/ @(\d+)$/)?.[1] ?? 0), 0);
  return {
    slug: v.slug, nama: v.nama, kategori: "makanan-berat", emoji: v.emoji, deskripsi: v.deskripsi,
    kesulitan: "Mudah", durasiMenit: Math.ceil((menit + 10) / 5) * 5, hasil: 10, satuan: "porsi",
    hargaJual: v.hargaJual, hargaPasar: v.hargaPasar, gasPerMasak: 5000,
    bahan: [...jumlah], kemasan: [["kemasan-box-nasi", 10]],
    alat: ["kompor", "wajan", "baskom", "rice-cooker", "ulekan", "saringan", "spatula", "timbangan", ...(v.alat ?? [])],
    bahanAsli: bagian.flatMap(([judul, isi]) => [`${judul}:`, ...isi.map(([k, q, ket]) => (k ? `${q} ${BAHAN_MAP[k].satuan} ${ket}` : `${q} ${ket}`))]),
    langkah, tips: [...v.tips, ...TIPS_AYAM],
  };
}

export const RESEP_GEPREK: Resep[] = buat(([
  {
    slug: "ayam-geprek-original", nama: "Ayam Geprek Original (Sambal Korek)", emoji: "🍗",
    deskripsi: "Versi dasar: ayam tepung digeprek dengan cabai rawit dan bawang putih mentah, lalu disiram minyak panas.",
    hargaJual: 21000, hargaPasar: [15000, 25000],
    sambal: [["cabai-rawit", 150, "cabai rawit merah"], ["bawang-putih", 30, "bawang putih (±8 siung)"], ["garam", 4, "garam"], ["minyak", 60, "minyak, panaskan"]],
    langkah: [
      "Ulek kasar cabai rawit, bawang putih, dan garam. Siram 60 ml minyak panas, aduk rata.",
      "Taruh ayam di cobek, geprek sampai pecah, lalu balur ±25 gram sambal. Sajikan dengan nasi dan timun.",
    ],
    tips: ["Resep ini kira-kira 8 rawit per porsi. Untuk level 1 pakai 2 rawit, level 3 pakai 6, level 5 pakai 10."],
  },
  {
    slug: "ayam-geprek-sambal-a-bawang", nama: "Ayam Geprek Sambal A: Bawang", emoji: "🧅",
    deskripsi: "Sambal bawang merah dan putih yang digoreng sebentar, gurih dan sedikit manis. Pedasnya sedang.",
    hargaJual: 22000, hargaPasar: [15000, 25000],
    sambal: [["cabai-rawit", 80, "cabai rawit merah"], ["cabai-merah", 60, "cabai merah keriting"], ["bawang-merah", 80, "bawang merah (±12 butir)"], ["bawang-putih", 50, "bawang putih (±12 siung)"], ["garam", 4, "garam"], ["gula-pasir", 5, "gula pasir"], ["kaldu-bubuk", 2, "kaldu bubuk"], ["minyak", 80, "minyak"]],
    langkah: [
      "Goreng cabai, bawang merah, dan bawang putih dengan 80 ml minyak api sedang sampai layu, jangan sampai cokelat. Tusuk cabai dulu supaya tidak meletup. @4",
      "Ulek kasar bersama garam, gula, dan kaldu bubuk, lalu campur dengan minyak bekas menggorengnya.",
      "Geprek ayam, beri ±30 gram sambal per porsi. Sajikan dengan nasi dan timun.",
    ],
    tips: ["Sambal yang sudah digoreng tahan 2 sampai 3 hari di kulkas dalam wadah tertutup."],
  },
  {
    slug: "ayam-geprek-sambal-b-mercon", nama: "Ayam Geprek Sambal B: Mercon", emoji: "🔥",
    deskripsi: "Pilihan paling pedas. Cabai rawitnya hampir dua kali versi original dan ditumis sampai matang.",
    hargaJual: 23000, hargaPasar: [17000, 27000],
    sambal: [["cabai-rawit", 250, "cabai rawit merah"], ["cabai-merah", 50, "cabai merah keriting"], ["bawang-merah", 40, "bawang merah"], ["bawang-putih", 40, "bawang putih"], ["garam", 5, "garam"], ["gula-pasir", 10, "gula pasir"], ["kaldu-bubuk", 3, "kaldu bubuk"], ["minyak", 100, "minyak"]],
    langkah: [
      "Ulek atau blender kasar semua cabai dan bawang tanpa air.",
      "Tumis dengan 100 ml minyak dan api kecil bersama garam, gula, dan kaldu sampai matang dan minyaknya kemerahan. Buka jendela karena uapnya pedih. @8",
      "Geprek ayam, balur ±35 gram sambal per porsi. Sajikan dengan nasi dan timun.",
    ],
    tips: ["Tulis peringatan pedas di menu dan pakai sarung tangan saat mengolah cabai."],
  },
  {
    slug: "ayam-geprek-sambal-c-matah", nama: "Ayam Geprek Sambal C: Matah", emoji: "🌿",
    deskripsi: "Irisan bawang merah, serai, daun jeruk, dan rawit mentah ala Bali. Segar dan harum.",
    hargaJual: 23000, hargaPasar: [17000, 27000],
    sambal: [["bawang-merah", 200, "bawang merah, iris tipis (±30 butir)"], ["cabai-rawit", 60, "cabai rawit merah, iris"], ["serai", 4, "serai, ambil bagian putihnya, iris halus"], ["daun-jeruk", 5, "daun jeruk, buang tulangnya, iris halus"], ["terasi", 5, "terasi, bakar sampai harum"], ["jeruk-nipis", 2, "jeruk nipis, peras"], ["garam", 5, "garam"], ["gula-pasir", 3, "gula pasir"], ["minyak", 80, "minyak, panaskan"]],
    langkah: [
      "Remas irisan bawang merah dengan garam, gula, dan terasi bakar sampai agak layu.",
      "Masukkan rawit, serai, dan daun jeruk. Siram 80 ml minyak panas, aduk, lalu beri air jeruk nipis setelah tidak terlalu panas.",
      "Geprek ayam, taruh ±30 gram sambal di atasnya. Sajikan dengan nasi dan timun.",
    ],
    tips: ["Sambal matah mentah, jadi buat secukupnya dan habiskan hari itu juga.", "Minyak kelapa membuat aromanya lebih khas. Sesuaikan harganya di HPP kalau menggantinya."],
  },
  {
    slug: "ayam-geprek-sambal-d-ijo", nama: "Ayam Geprek Sambal D: Ijo", emoji: "🫑",
    deskripsi: "Sambal cabai hijau ulek kasar dengan tomat. Pedasnya ringan, cocok untuk yang tidak kuat rawit.",
    hargaJual: 22000, hargaPasar: [15000, 25000],
    sambal: [["cabai-hijau", 200, "cabai hijau keriting"], ["cabai-rawit", 40, "cabai rawit hijau"], ["tomat", 100, "tomat hijau"], ["bawang-merah", 60, "bawang merah"], ["bawang-putih", 20, "bawang putih"], ["daun-jeruk", 2, "daun jeruk"], ["garam", 5, "garam"], ["gula-pasir", 5, "gula pasir"], ["minyak", 60, "minyak"]],
    langkah: [
      "Rebus cabai hijau, rawit, tomat, bawang merah, dan bawang putih sampai layu, lalu tiriskan sampai kering. @5",
      "Ulek kasar bersama garam dan gula.",
      "Tumis dengan 60 ml minyak dan daun jeruk sampai airnya berkurang dan harum. @5",
      "Geprek ayam, beri ±35 gram sambal per porsi. Sajikan dengan nasi dan timun.",
    ],
    tips: ["Jangan menumis terlalu lama supaya warnanya tetap hijau."], alat: ["panci"],
  },
  {
    slug: "ayam-geprek-sambal-e-keju", nama: "Ayam Geprek Sambal E: Keju Mozzarella", emoji: "🧀",
    deskripsi: "Ayam geprek sambal bawang ditutup mozzarella leleh. Rasa gurih kejunya menahan pedas.",
    hargaJual: 32000, hargaPasar: [22000, 38000],
    sambal: [["cabai-rawit", 80, "cabai rawit merah"], ["cabai-merah", 40, "cabai merah keriting"], ["bawang-putih", 40, "bawang putih"], ["garam", 3, "garam"], ["gula-pasir", 5, "gula pasir"], ["minyak", 60, "minyak"]],
    topping: ["Topping", [["mozzarella", 300, "keju mozzarella, parut (30 gram per porsi)"]]],
    langkah: [
      "Goreng cabai dan bawang putih dengan 60 ml minyak sampai layu, ulek kasar bersama garam dan gula, lalu campur minyaknya. @4",
      "Geprek ayam, balur ±20 gram sambal per porsi, lalu taburi 30 gram mozzarella.",
      "Taruh ayam di teflon dengan api kecil, tutup sampai keju meleleh. Kerjakan 2 sampai 3 porsi sekali masuk. Bisa juga memakai torch. @8",
      "Sajikan segera dengan nasi dan timun selagi kejunya masih mulur.",
    ],
    tips: ["Garam sambalnya dikurangi karena keju sudah asin.", "Timbang kejunya. Lebih 10 gram saja menambah modal sekitar Rp1.500 per porsi."], alat: ["teflon"],
  },
  {
    slug: "ayam-geprek-sambal-f-terasi", nama: "Ayam Geprek Sambal F: Terasi Tomat", emoji: "🍅",
    deskripsi: "Sambal terasi matang dengan tomat dan gula merah. Rasanya gurih, manis, dan sedikit asam.",
    hargaJual: 22000, hargaPasar: [15000, 25000],
    sambal: [["cabai-rawit", 60, "cabai rawit merah"], ["cabai-merah", 80, "cabai merah keriting"], ["tomat", 150, "tomat merah"], ["bawang-merah", 60, "bawang merah"], ["terasi", 15, "terasi, bakar atau goreng (±1 sdm)"], ["gula-merah", 15, "gula merah, sisir"], ["garam", 3, "garam"], ["jeruk-nipis", 1, "jeruk nipis, peras"], ["minyak", 60, "minyak"]],
    langkah: [
      "Goreng cabai, tomat, dan bawang merah dengan 60 ml minyak sampai layu. @5",
      "Ulek bersama terasi matang, gula merah, dan garam, lalu tumis lagi sampai airnya berkurang. @5",
      "Angkat, beri air jeruk nipis. Geprek ayam, beri ±35 gram sambal per porsi, lalu sajikan dengan nasi dan timun.",
    ],
    tips: ["Kadar garam terasi berbeda-beda. Cicipi dulu sebelum menambah garam."],
  },
  {
    slug: "ayam-geprek-sambal-g-kemangi", nama: "Ayam Geprek Sambal G: Kemangi", emoji: "🍃",
    deskripsi: "Sambal bawang dengan daun kemangi yang dimasukkan terakhir supaya tetap wangi.",
    hargaJual: 22000, hargaPasar: [15000, 25000],
    sambal: [["cabai-rawit", 100, "cabai rawit merah"], ["bawang-merah", 60, "bawang merah"], ["bawang-putih", 30, "bawang putih"], ["kemangi", 60, "daun kemangi, petik daunnya"], ["garam", 4, "garam"], ["gula-pasir", 5, "gula pasir"], ["minyak", 70, "minyak"]],
    langkah: [
      "Ulek kasar cabai, bawang merah, bawang putih, garam, dan gula.",
      "Tumis dengan 70 ml minyak sampai matang dan harum. Matikan api, masukkan kemangi, aduk sampai layu. @5",
      "Geprek ayam, beri ±30 gram sambal per porsi. Sajikan dengan nasi dan timun.",
    ],
    tips: ["Cuci kemangi lalu keringkan betul supaya sambal tidak cepat basi."],
  },
  {
    slug: "ayam-geprek-sambal-h-kecombrang", nama: "Ayam Geprek Sambal H: Kecombrang", emoji: "🌺",
    deskripsi: "Irisan bunga kecombrang memberi aroma bunga dan rasa asam segar yang jarang ada di warung geprek lain.",
    hargaJual: 24000, hargaPasar: [17000, 28000],
    sambal: [["kecombrang", 100, "bunga kecombrang, iris tipis (±3 kuntum)"], ["bawang-merah", 100, "bawang merah, iris tipis"], ["cabai-rawit", 70, "cabai rawit merah, iris"], ["serai", 2, "serai, ambil bagian putihnya, iris halus"], ["terasi", 5, "terasi, bakar sampai harum"], ["jeruk-nipis", 2, "jeruk nipis, peras"], ["garam", 5, "garam"], ["gula-pasir", 5, "gula pasir"], ["minyak", 80, "minyak"]],
    langkah: [
      "Tumis kecombrang, bawang merah, rawit, dan serai dengan 80 ml minyak sampai layu. @3",
      "Masukkan terasi, garam, dan gula, aduk rata. Matikan api, lalu beri air jeruk nipis.",
      "Geprek ayam, taruh ±30 gram sambal di atasnya. Sajikan dengan nasi dan timun.",
    ],
    tips: ["Buang kelopak luar dan bonggol kecombrang yang keras.", "Pastikan pasokan kecombrang dulu sebelum masuk menu tetap. Harganya berbeda jauh antar daerah."],
  },
  {
    slug: "ayam-geprek-sambal-i-telur-asin", nama: "Ayam Geprek Sambal I: Telur Asin", emoji: "🥚",
    deskripsi: "Saus kuning telur asin yang gurih dan creamy, dengan sedikit rawit dan daun jeruk.",
    hargaJual: 27000, hargaPasar: [20000, 33000],
    sambal: [["telur-asin", 6, "telur asin matang, ambil kuningnya, haluskan"], ["margarin", 50, "margarin"], ["bawang-putih", 20, "bawang putih, cincang"], ["cabai-rawit", 40, "cabai rawit merah, iris"], ["daun-jeruk", 3, "daun jeruk, iris halus"], ["susu-cair", 150, "susu cair"], ["gula-pasir", 5, "gula pasir"]],
    langkah: [
      "Lelehkan margarin dengan api kecil, tumis bawang putih, rawit, dan daun jeruk sampai harum. @2",
      "Masukkan kuning telur asin, aduk sampai berbusa. @2",
      "Tuang susu dan gula, aduk sampai kental dan licin. Jangan ditambah garam. @3",
      "Geprek ayam, siram ±30 gram saus per porsi. Sajikan dengan nasi dan timun.",
    ],
    tips: ["Cincang putih telur asinnya untuk taburan supaya tidak terbuang.", "Saus ini memakai susu dan telur. Simpan di kulkas dan habiskan dalam 1 hari."],
  },
  {
    slug: "ayam-geprek-sambal-j-mangga", nama: "Ayam Geprek Sambal J: Mangga Muda", emoji: "🥭",
    deskripsi: "Serutan mangga muda dengan sambal terasi. Asamnya mengimbangi ayam goreng yang berminyak.",
    hargaJual: 22000, hargaPasar: [16000, 26000],
    sambal: [["mangga-muda", 300, "mangga muda (berat dengan kulit dan biji), kupas, serut"], ["cabai-rawit", 80, "cabai rawit merah"], ["bawang-merah", 40, "bawang merah"], ["terasi", 8, "terasi, bakar sampai harum"], ["gula-merah", 20, "gula merah, sisir"], ["garam", 4, "garam"], ["minyak", 40, "minyak, panaskan"]],
    langkah: [
      "Ulek cabai, bawang merah, terasi, gula merah, dan garam. Siram 40 ml minyak panas, aduk rata.",
      "Campur dengan serutan mangga sesaat sebelum disajikan supaya tidak berair.",
      "Geprek ayam, taruh ±35 gram sambal di atasnya. Sajikan dengan nasi dan timun.",
    ],
    tips: ["Pilih mangga yang keras dan asam. Kalau musimnya lewat, pakai kedondong atau nanas mengkal."],
  },
] satisfies Varian[]).map(susun));
