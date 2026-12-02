// Katalog harga bahan & kemasan (perkiraan harga pasar Indonesia, Des 2026).
// hargaBeli = harga untuk membeli `isiBeli` satuan. Pengguna bisa mengubah harga ini sesuai pasar di kotanya.

export type Satuan = "gram" | "ml" | "butir" | "buah" | "lembar" | "pcs";

export type Bahan = {
  key: string;
  nama: string;
  satuan: Satuan;
  isiBeli: number;
  hargaBeli: number;
  kemasanBeli: string; // cara beli di pasar, mis. "1 kg", "1 liter"
  jenis: "bahan" | "kemasan";
};

const b = (
  key: string,
  nama: string,
  satuan: Satuan,
  isiBeli: number,
  hargaBeli: number,
  kemasanBeli: string,
  jenis: "bahan" | "kemasan" = "bahan",
): Bahan => ({ key, nama, satuan, isiBeli, hargaBeli, kemasanBeli, jenis });

export const BAHAN: Bahan[] = [
  // Tepung & gula
  b("terigu", "Tepung terigu serbaguna", "gram", 1000, 13000, "1 kg"),
  b("terigu-protein-tinggi", "Tepung terigu protein tinggi", "gram", 1000, 15000, "1 kg"),
  b("tapioka", "Tepung tapioka (aci)", "gram", 500, 8000, "500 g"),
  b("tepung-beras", "Tepung beras", "gram", 500, 9000, "500 g"),
  b("tepung-ketan", "Tepung ketan putih", "gram", 500, 11000, "500 g"),
  b("maizena", "Tepung maizena", "gram", 250, 9000, "250 g"),
  b("tepung-panir", "Tepung roti (panir)", "gram", 250, 9000, "250 g"),
  b("tepung-bumbu", "Tepung bumbu serbaguna", "gram", 200, 7000, "200 g"),
  b("gula-pasir", "Gula pasir", "gram", 1000, 18000, "1 kg"),
  b("gula-merah", "Gula merah / gula jawa", "gram", 500, 15000, "500 g"),
  b("gula-aren-cair", "Gula aren cair", "ml", 500, 25000, "botol 500 ml"),
  b("gula-halus", "Gula halus", "gram", 250, 8000, "250 g"),
  b("garam", "Garam halus", "gram", 250, 4000, "250 g"),

  // Telur, susu, lemak
  b("telur", "Telur ayam", "butir", 16, 30000, "1 kg (±16 butir)"),
  b("minyak", "Minyak goreng", "ml", 1000, 19000, "1 liter"),
  b("margarin", "Margarin", "gram", 200, 9000, "200 g"),
  b("susu-cair", "Susu cair UHT plain", "ml", 1000, 20000, "1 liter"),
  b("skm", "Susu kental manis", "gram", 370, 13000, "kaleng 370 g"),
  b("susu-bubuk", "Susu bubuk full cream", "gram", 400, 45000, "400 g"),
  b("keju", "Keju cheddar", "gram", 165, 22000, "165 g"),
  b("mayones", "Mayones", "gram", 1000, 38000, "1 kg"),
  b("santan", "Santan instan", "ml", 65, 4000, "65 ml"),

  // Cokelat & pemanis kue
  b("cokelat-bubuk", "Cokelat bubuk", "gram", 100, 12000, "100 g"),
  b("cokelat-batang", "Dark cooking chocolate", "gram", 250, 22000, "250 g"),
  b("meses", "Meses cokelat", "gram", 225, 12000, "225 g"),
  b("ragi", "Ragi instan", "gram", 11, 3000, "sachet 11 g"),
  b("baking-powder", "Baking powder", "gram", 45, 6000, "45 g"),
  b("soda-kue", "Soda kue", "gram", 50, 5000, "50 g"),
  b("vanili", "Vanili bubuk", "gram", 20, 5000, "20 g"),
  b("sp", "Pengemulsi (SP/TBM)", "gram", 70, 9000, "70 g"),
  b("agar-agar", "Agar-agar bubuk", "gram", 7, 4000, "sachet 7 g"),
  b("pasta-pandan", "Pasta pandan", "ml", 30, 8000, "botol 30 ml"),
  b("kelapa-parut", "Kelapa parut", "gram", 250, 7000, "250 g"),

  // Bumbu dapur
  b("bawang-putih", "Bawang putih", "gram", 250, 10000, "250 g"),
  b("bawang-merah", "Bawang merah", "gram", 250, 12000, "250 g"),
  b("bawang-bombay", "Bawang bombay", "gram", 250, 9000, "250 g"),
  b("cabai-rawit", "Cabai rawit", "gram", 100, 8000, "100 g"),
  b("cabai-merah", "Cabai merah keriting", "gram", 100, 7000, "100 g"),
  b("cabai-bubuk", "Cabai bubuk", "gram", 50, 8000, "50 g"),
  b("daun-bawang", "Daun bawang", "gram", 100, 5000, "100 g"),
  b("seledri", "Seledri", "gram", 50, 3000, "50 g"),
  b("daun-jeruk", "Daun jeruk", "gram", 20, 2000, "1 ikat kecil"),
  b("serai", "Serai", "buah", 5, 3000, "1 ikat (5 batang)"),
  b("jahe", "Jahe", "gram", 100, 4000, "100 g"),
  b("kencur", "Kencur", "gram", 50, 3000, "50 g"),
  b("merica", "Merica bubuk", "gram", 50, 7000, "50 g"),
  b("ketumbar", "Ketumbar bubuk", "gram", 50, 5000, "50 g"),
  b("kaldu-bubuk", "Kaldu bubuk ayam", "gram", 100, 9000, "100 g"),
  b("kecap-manis", "Kecap manis", "ml", 520, 22000, "botol 520 ml"),
  b("kecap-asin", "Kecap asin", "ml", 135, 6000, "botol 135 ml"),
  b("saus-tiram", "Saus tiram", "ml", 133, 10000, "botol 133 ml"),
  b("saus-sambal", "Saus sambal", "ml", 340, 12000, "botol 340 ml"),
  b("saus-tomat", "Saus tomat", "ml", 340, 11000, "botol 340 ml"),
  b("kacang-tanah", "Kacang tanah kupas", "gram", 500, 18000, "500 g"),
  b("jeruk-nipis", "Jeruk nipis", "buah", 10, 6000, "1/4 kg (±10 buah)"),
  b("wijen", "Wijen sangrai", "gram", 100, 9000, "100 g"),

  // Protein & sayur
  b("ayam-fillet", "Daging ayam fillet", "gram", 1000, 55000, "1 kg"),
  b("ayam-potong", "Ayam potong (paha/dada)", "gram", 1000, 40000, "1 kg"),
  b("sosis", "Sosis ayam", "gram", 500, 25000, "500 g"),
  b("bakso-ikan", "Bakso ikan", "gram", 500, 22000, "500 g"),
  b("ikan-tenggiri", "Daging ikan tenggiri giling", "gram", 500, 45000, "500 g"),
  b("tahu-putih", "Tahu putih", "buah", 10, 10000, "10 potong"),
  b("tahu-pong", "Tahu pong/tahu kopong", "buah", 20, 12000, "20 potong"),
  b("kol", "Kol", "gram", 1000, 10000, "1 kg"),
  b("wortel", "Wortel", "gram", 1000, 14000, "1 kg"),
  b("tauge", "Tauge", "gram", 250, 4000, "250 g"),
  b("timun", "Timun", "gram", 500, 6000, "500 g"),
  b("tomat", "Tomat", "gram", 500, 8000, "500 g"),
  b("selada", "Selada", "gram", 250, 8000, "250 g"),
  b("kentang", "Kentang", "gram", 1000, 18000, "1 kg"),
  b("pisang-kepok", "Pisang kepok", "buah", 14, 25000, "1 sisir (±14 buah)"),
  b("pisang-raja", "Pisang raja/tanduk", "buah", 12, 30000, "1 sisir (±12 buah)"),
  b("beras", "Beras", "gram", 5000, 72000, "5 kg"),
  b("makaroni", "Makaroni kering", "gram", 500, 15000, "500 g"),
  b("mie-telur", "Mie telur kering", "gram", 200, 7000, "200 g"),
  b("kulit-lumpia", "Kulit lumpia", "lembar", 50, 15000, "50 lembar"),
  b("kulit-dimsum", "Kulit dimsum/pangsit", "lembar", 50, 10000, "50 lembar"),
  b("daun-pisang", "Daun pisang", "lembar", 20, 5000, "1 ikat (±20 lembar)"),

  // Minuman
  b("teh-celup", "Teh celup melati", "pcs", 25, 7000, "kotak 25 kantong"),
  b("kopi-bubuk", "Kopi bubuk robusta", "gram", 200, 28000, "200 g"),
  b("es-batu", "Es batu kristal", "gram", 5000, 10000, "1 karung kecil (5 kg)"),
  b("boba", "Boba/pearl tapioka", "gram", 1000, 30000, "1 kg"),
  b("jeruk-peras", "Jeruk peras", "gram", 1000, 20000, "1 kg"),

  // Kemasan
  b("kerupuk-mentah", "Kerupuk mentah (seblak)", "gram", 500, 12000, "1/2 kg"),
  b("roti-tawar", "Roti tawar tebal (roti bandung)", "lembar", 12, 16000, "1 bungkus (12 lembar)"),
  b("sirup-merah", "Sirup merah (cocopandan/DHT)", "ml", 620, 18000, "1 botol 620 ml"),
  b("bumbu-tabur", "Bumbu tabur (balado/keju/jagung)", "gram", 100, 8000, "1 pak 100 g"),
  // Bahan resep kekinian dunia
  b("butter", "Butter (mentega asli)", "gram", 200, 40000, "1 blok 200 g"),
  b("mozzarella", "Keju mozzarella", "gram", 250, 38000, "1 pak 250 g"),
  b("matcha", "Bubuk matcha (culinary)", "gram", 100, 70000, "1 pak 100 g"),
  b("teh-thai", "Bubuk teh Thailand (Thai tea)", "gram", 400, 70000, "1 pak 400 g"),
  b("ubi-ungu", "Ubi ungu", "gram", 1000, 16000, "1 kg"),
  b("jagung-manis", "Jagung manis pipil", "gram", 1000, 14000, "1 kg (±4 tongkol)"),
  b("air-kelapa", "Air kelapa muda", "ml", 1000, 15000, "1 liter"),
  b("minuman-cola", "Minuman soda cola", "ml", 1500, 17000, "1 botol 1,5 L"),
  b("soda-lemon", "Minuman soda lemon-lime", "ml", 1500, 17000, "1 botol 1,5 L"),
  b("sirup-kelapa", "Sirup rasa kelapa", "ml", 500, 25000, "1 botol 500 ml"),
  b("stroberi", "Stroberi segar", "gram", 250, 22000, "1 pak 250 g"),
  b("tteok", "Tteok (kue beras Korea) beku", "gram", 500, 32000, "1 pak 500 g"),
  b("gochujang", "Gochujang (pasta cabai Korea)", "gram", 500, 48000, "1 kotak 500 g"),
  b("selai-pistachio", "Selai/krim pistachio", "gram", 200, 70000, "1 toples 200 g"),
  b("puff-pastry", "Lembar croissant/puff pastry beku", "lembar", 10, 45000, "1 pak (10 lembar)"),
  b("kemasan-mika", "Mika plastik/thinwall kecil", "pcs", 25, 25000, "1 pak (25 pcs)", "kemasan"),
  b("kemasan-box-kecil", "Box kertas kecil (snack)", "pcs", 50, 40000, "1 pak (50 pcs)", "kemasan"),
  b("kemasan-box-nasi", "Box kertas nasi / rice bowl", "pcs", 50, 60000, "1 pak (50 pcs)", "kemasan"),
  b("kemasan-cup", "Cup plastik 16 oz + tutup", "pcs", 50, 35000, "1 pak (50 pcs)", "kemasan"),
  b("kemasan-cup-kecil", "Cup puding 100 ml + tutup", "pcs", 50, 22000, "1 pak (50 pcs)", "kemasan"),
  b("kemasan-sedotan", "Sedotan besar (boba)", "pcs", 100, 12000, "1 pak (100 pcs)", "kemasan"),
  b("kemasan-plastik-klip", "Plastik klip/standing pouch", "pcs", 50, 20000, "1 pak (50 pcs)", "kemasan"),
  b("kemasan-paper-wrap", "Kertas makanan (food wrap)", "lembar", 100, 15000, "100 lembar", "kemasan"),
  b("kemasan-tusuk", "Tusuk sate/sempol", "pcs", 100, 5000, "1 ikat (100 pcs)", "kemasan"),
  b("kemasan-sendok", "Sendok plastik", "pcs", 100, 10000, "1 pak (100 pcs)", "kemasan"),
  b("kemasan-stiker", "Stiker label merek", "pcs", 100, 15000, "100 pcs (cetak)", "kemasan"),
];

export const BAHAN_MAP: Record<string, Bahan> = Object.fromEntries(BAHAN.map((x) => [x.key, x]));

export type Alat = { key: string; nama: string; harga: number };

export const ALAT: Alat[] = [
  { key: "kompor", nama: "Kompor gas 1 tungku", harga: 200000 },
  { key: "tabung-gas", nama: "Tabung LPG 3 kg (isi)", harga: 180000 },
  { key: "wajan", nama: "Wajan 32 cm", harga: 75000 },
  { key: "panci", nama: "Panci sedang", harga: 70000 },
  { key: "teflon", nama: "Teflon/pan anti lengket", harga: 85000 },
  { key: "kukusan", nama: "Panci kukusan 2 susun", harga: 120000 },
  { key: "baskom", nama: "Baskom & mangkuk adonan", harga: 40000 },
  { key: "spatula", nama: "Spatula & sutil", harga: 30000 },
  { key: "saringan", nama: "Serokan/saringan minyak", harga: 25000 },
  { key: "timbangan", nama: "Timbangan digital dapur", harga: 60000 },
  { key: "mixer", nama: "Mixer tangan", harga: 220000 },
  { key: "blender", nama: "Blender", harga: 250000 },
  { key: "oven", nama: "Oven tangkring", harga: 300000 },
  { key: "cetakan-kue-cubit", nama: "Cetakan kue cubit", harga: 90000 },
  { key: "cetakan-bolu", nama: "Cetakan bolu kukus + paper cup", harga: 40000 },
  { key: "loyang", nama: "Loyang & cetakan puding", harga: 50000 },
  { key: "shaker", nama: "Shaker & takaran minuman", harga: 45000 },
  { key: "rice-cooker", nama: "Rice cooker", harga: 300000 },
  { key: "ulekan", nama: "Cobek & ulekan", harga: 50000 },
  { key: "waffle-maker", nama: "Waffle maker listrik", harga: 220000 },
];

export const ALAT_MAP: Record<string, Alat> = Object.fromEntries(ALAT.map((x) => [x.key, x]));
