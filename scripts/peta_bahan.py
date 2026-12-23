"""Ubah baris bahan ("2 sdm kecap manis") jadi [key, jumlah] sesuai satuan di bahan.ts."""
import re

PECAHAN = {"1/2": .5, "1/4": .25, "3/4": .75, "1/3": 1/3, "2/3": 2/3, "1/8": .125}
SATUAN = {
    "kg": "kg", "kilogram": "kg", "gram": "g", "gr": "g", "g": "g", "grm": "g", "ons": "ons",
    "ml": "ml", "cc": "ml", "liter": "l", "ltr": "l", "l": "l",
    "sdm": "sdm", "sendok makan": "sdm", "sdt": "sdt", "sendok teh": "sdt", "sds": "sds", "sendok sayur": "sds",
    "butir": "butir", "btr": "butir", "siung": "siung", "buah": "buah", "bh": "buah", "biji": "buah", "lembar": "lembar", "lbr": "lembar",
    "batang": "batang", "btg": "batang", "tangkai": "batang", "cm": "cm", "ruas": "ruas", "ruas jari": "ruas",
    "bungkus": "bungkus", "bks": "bungkus", "sachet": "bungkus", "saset": "bungkus", "sacet": "bungkus", "pak": "bungkus", "pack": "bungkus", "kantong": "bungkus",
    "keping": "keping", "kpg": "keping", "ekor": "ekor", "potong": "potong", "ptg": "potong", "genggam": "genggam", "ikat": "ikat",
    "gelas": "gelas", "cup": "cup", "cangkir": "cup", "mangkuk": "gelas", "kaleng": "kaleng", "papan": "papan", "blok": "blok", "buku": "ruas",
    "jumput": "jumput", "sejumput": "jumput", "lonjor": "buah", "kotak": "kotak", "bonggol": "buah", "kuntum": "buah", "helai": "lembar", "tetes": "tetes",
}
# Faktor umum ke satuan dasar bahan (gram / ml)
UMUM = {"g": 1, "kg": 1000, "ons": 100, "ml": 1, "l": 1000, "sdm": 12, "sdt": 4, "sds": 30, "gelas": 200, "cup": 220, "jumput": 1, "tetes": .05, "genggam": 30}

def angka(s):
    s = s.strip().replace(",", ".")
    m = re.match(r"^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)", s)
    if m: return (float(m.group(1)) + float(m.group(2))) / 2, m.end()
    m = re.match(r"^(\d+)\s+(\d/\d)", s)
    if m and m.group(2) in PECAHAN: return int(m.group(1)) + PECAHAN[m.group(2)], m.end()
    m = re.match(r"^(\d/\d)", s)
    if m and m.group(1) in PECAHAN: return PECAHAN[m.group(1)], m.end()
    m = re.match(r"^(\d+(?:\.\d+)?)", s)
    if m: return float(m.group(1)), m.end()
    return None, 0

def urai(teks):
    """-> (jumlah|None, satuan|None, nama)"""
    t = teks.lower().strip()
    t = re.sub(r"^[±+~]\s*", "", t)
    if t.startswith("sejumput"): return 1, "jumput", t[8:].strip()
    q, n = angka(t)
    rest = t[n:].strip()
    sat = None
    for kata in sorted(SATUAN, key=len, reverse=True):
        if re.match(rf"^{re.escape(kata)}\b", rest):
            sat = SATUAN[kata]; rest = rest[len(kata):].strip(); break
    # "Pure mangga 120gr" / "garam secukupnya"
    if q is None:
        m = re.search(r"(\d+(?:[.,]\d+)?)\s*(gram|gr|g|ml|kg)\b", t)
        if m: q = float(m.group(1).replace(",", ".")); sat = SATUAN[m.group(2)]; rest = (t[:m.start()] + t[m.end():]).strip()
    return q, sat, rest

# key -> faktor khusus per satuan hitung (dalam satuan dasar bahan)
KHUSUS = {
    "bawang-putih": {"siung": 5, "buah": 5, "butir": 5, "bonggol": 30},
    "bawang-merah": {"butir": 7, "siung": 7, "buah": 7},
    "bawang-bombay": {"buah": 150, "butir": 150},
    "cabai-rawit": {"buah": 2, "biji": 2},
    "cabai-merah": {"buah": 10, "biji": 10},
    "cabai-merah-besar": {"buah": 15},
    "cabai-hijau": {"buah": 12},
    "kulit-tahu": {"lembar": 15, "buah": 15}, "kemiri": {"butir": 2, "buah": 2, "biji": 2},
    "jahe": {"cm": 8, "ruas": 10, "buah": 20},
    "lengkuas": {"cm": 10, "ruas": 15, "buah": 20},
    "kunyit": {"cm": 6, "ruas": 8},
    "kencur": {"cm": 4, "ruas": 5},
    "serai": {"batang": 1, "buah": 1, "g": 1/15},
    "daun-salam": {"lembar": 1, "g": 1},
    "daun-jeruk": {"lembar": 0.5},
    "daun-pandan": {"lembar": 1, "g": 1/3, "ml": 1/60},
    "daun-bawang": {"batang": 15, "buah": 15},
    "seledri": {"batang": 5, "tangkai": 5},
    "tomat": {"buah": 100},
    "kentang": {"buah": 150},
    "wortel": {"buah": 100, "batang": 100},
    "timun": {"buah": 150},
    "jeruk-nipis": {"buah": 1, "ml": 1/15, "sdm": 1/3, "sdt": 1/8},
    "telur": {"butir": 1, "buah": 1, "g": 1/55, "kuning": 1},
    "telur-puyuh": {"butir": 1, "buah": 1},
    "tahu-putih": {"buah": 1, "potong": 1, "papan": 10, "kotak": 1, "g": 1/80},
    "tahu-pong": {"buah": 1},
    "ayam-utuh": {"ekor": 1000, "buah": 1000},
    "ayam-potong": {"ekor": 1000, "potong": 100},
    "sayap-ayam": {"buah": 60, "potong": 60},
    "kulit-lumpia": {"lembar": 1},
    "kulit-dimsum": {"lembar": 1, "g": 1/4},
    "daun-pisang": {"lembar": 1},
    "roti-tawar": {"lembar": 1, "buah": 1},
    "teh-celup": {"bungkus": 1, "buah": 1},
    "bubuk-puding": {"bungkus": 1, "g": 1/10},
    "agar-agar": {"bungkus": 7},
    "agar-agar-jelly": {"bungkus": 10},
    "pisang-kepok": {"buah": 1, "g": 1/100},
    "pisang-raja": {"buah": 1},
    "pisang-ambon": {"buah": 120},
    "kaldu-blok": {"buah": 1, "blok": 1, "butir": 1, "bungkus": 1},
    "mozzarella": {},
    "keju": {"lembar": 15},
    "sosis": {"buah": 25, "batang": 25}, "nasi": {"gelas": 150, "genggam": 60, "buah": 200}, "keluwak": {"buah": 10, "butir": 10}, "mie-telur": {"bungkus": 200}, "belimbing-wuluh": {"buah": 12}, "kecombrang": {"buah": 40, "batang": 40}, "bakso-sapi": {"buah": 12, "butir": 12}, "bakso-ikan": {"buah": 12, "butir": 12}, "abon": {}, "kolang-kaling": {"buah": 10}, "jamur": {"buah": 12}, "tempe": {"papan": 500}, "petis": {}, "kerang": {}, "lada": {},
    "apel": {"buah": 180},
    "jeruk-manis": {"buah": 150},
    "lemon": {"buah": 1, "ml": 1/40, "sdm": 1/3},
    "jamur-kuping": {"buah": 2},
    "jamur-shitake": {"buah": 10},
    "buncis": {"buah": 6, "batang": 6},
    "mangga": {"buah": 300}, "mangga-muda": {"buah": 250}, "alpukat": {"buah": 250}, "nanas": {"buah": 1000},
    "zukini": {"buah": 250}, "melon": {"buah": 1500}, "buah-naga": {"buah": 350}, "kiwi": {"buah": 80},
    "paprika": {"buah": 150},
    "terong": {"buah": 200},
    "brokoli": {"buah": 300, "kuntum": 15},
    "kembang-kol": {"buah": 400},
    "jagung-manis": {"buah": 150, "tongkol": 150},
    "sawi": {"ikat": 250, "batang": 60, "lembar": 15},
    "bayam": {"ikat": 200},
    "kangkung": {"ikat": 250},
    "kacang-panjang": {"ikat": 250, "batang": 10},
    "buncis": {},
    "selada": {"lembar": 15},
    "kol": {"lembar": 25, "buah": 800},
    "biskuit": {"keping": 8},
    "biskuit-oreo": {"keping": 11},
    "ragi": {"bungkus": 11},
    "vanili": {"bungkus": 1, "batang": 3},
    "kaldu-bubuk": {"bungkus": 9},
    "santan": {"bungkus": 65, "kaleng": 400},
    "skm": {"bungkus": 40, "kaleng": 370},
    "kecap-manis": {"bungkus": 20},
    "susu-bubuk": {"bungkus": 27},
    "kornet": {"kaleng": 200},
    "buah-kaleng": {"kaleng": 565},
    "susu-evaporasi": {"kaleng": 380},
        "kemangi": {"ikat": 50, "genggam": 15, "batang": 3, "lembar": .1},
    "bunga-lawang": {"buah": 1, "biji": 1, "butir": 1},
    "cengkih": {"buah": .1, "butir": .1, "batang": .1},
    "kayu-manis": {"batang": 3, "cm": 1},
    "pala": {"butir": 5, "buah": 5},
    "kapulaga": {"butir": .3, "buah": .3},
    "asam-jawa": {"buah": 5, "biji": 5},
    "gula-merah": {"buah": 100},
    "terasi": {"bungkus": 5, "buah": 5, "cm": 3},
    "petai": {"papan": 25, "buah": 25},
    "udang": {"ekor": 15},
    "cabai-kering": {"buah": 1.5, "biji": 1.5},
    "stroberi": {"buah": 15}, "anggur": {"buah": 6}, "durian": {"buah": 30}, "nangka": {"buah": 20}, "kiwi": {"buah": 75}, "alpukat": {"buah": 250}, "melon": {"buah": 1500}, "buah-naga": {"buah": 400}, "kelapa-muda": {"buah": 200, "butir": 200},
    "cumi": {"ekor": 60},
    "ikan-asin": {"potong": 20},
    "kerupuk": {},
    "mi-instan": {"bungkus": 1},
    "kertas-roti": {},
}

# Berat satu sendok takar rata (gram; bahan cair memakai ml: 1 sdm = 15, 1 sdt = 5).
SENDOK = {
    "garam": (15, 5), "gula-pasir": (12, 4), "gula-halus": (8, 3), "gula-merah": (12, 4), "merica": (6, 2), "ketumbar": (6, 2), "jintan": (6, 2),
    "pala": (6, 2), "kayu-manis": (6, 2), "cabai-bubuk": (7, 2.5), "bawang-putih-bubuk": (9, 3), "kaldu-bubuk": (9, 3), "bumbu-kari": (6, 2), "andaliman": (6, 2),
    "cengkih": (6, 2), "kapulaga": (6, 2), "adas": (6, 2), "herba-kering": (3, 1), "baking-powder": (12, 4), "soda-kue": (12, 4), "ragi": (9, 3), "bread-improver": (9, 3),
    "vanili": (6, 2), "susu-bubuk": (8, 3), "krimer": (8, 3), "cokelat-bubuk": (7, 2.5), "kopi-bubuk": (5, 2), "matcha": (6, 2), "milo": (8, 3), "teh-thai": (6, 2),
    "terigu": (8, 3), "terigu-protein-tinggi": (8, 3), "terigu-protein-rendah": (8, 3), "maizena": (8, 3), "tapioka": (8, 3), "tepung-beras": (8, 3),
    "tepung-ketan": (8, 3), "tepung-custard": (8, 3), "tepung-panir": (7, 2.5), "tepung-kentang": (9, 3), "hunkwe": (8, 3), "gelatin": (9, 3), "agar-agar": (8, 2.5),
    "agar-agar-jelly": (9, 3), "cream-tartar": (9, 3), "sp": (15, 5), "kelapa-parut": (6, 2), "bawang-goreng": (5, 2), "wijen": (9, 3), "ebi": (6, 2), "teri": (8, 3),
    "kacang-tanah": (9, 3), "kacang-mete": (9, 3), "almond": (7, 2.5), "kenari": (7, 2.5), "terasi": (15, 5), "daun-bawang": (6, 2), "seledri": (4, 1.5), "kemangi": (3, 1),
    "bawang-putih": (10, 3), "bawang-merah": (10, 3), "bawang-bombay": (10, 3), "jahe": (10, 4), "lengkuas": (10, 4), "kunyit": (10, 4), "asam-jawa": (15, 5),
    "margarin": (14, 5), "butter": (14, 5), "shortening": (13, 4.5), "mayones": (14, 5), "mustard": (15, 5), "skm": (20, 7), "yogurt": (15, 5), "gochujang": (17, 6),
    "petis": (17, 6), "selai-kacang": (16, 5), "selai-cokelat": (18, 6), "selai-buah": (18, 6), "saus-karamel": (18, 6), "saus-charsiew": (17, 6), "keju": (7, 2.5), "parmesan": (5, 2),
    "meses": (12, 4), "whipping-cream": (15, 5), "cornflakes": (3, 1), "oat": (6, 2), "chia-seed": (11, 4), "abon": (5, 2),
}

# Pola nama -> key. Urutan penting: yang lebih spesifik dulu.
# Aturan paling spesifik. Diletakkan paling depan karena kata umum (ayam, sapi, susu, telur, garam) sering
# muncul di nama bahan lain: "mi telur" bukan telur, "petis udang" bukan udang, "daun pisang" bukan pisang.
KHUSUS_DULU = [
    (r"tulang sapi|karkas sapi", "tulang-sapi"), (r"(tulang|karkas) ayam", "tulang-ayam"), (r"(tulang|karkas|kepala)( dan (tulang|kepala))? ikan", "tulang-ikan"),
    (r"kaldu.*(bubuk|instan|jamur)|bubuk kaldu|kaldu instan|vetsin|penyedap|garam sapi", "kaldu-bubuk"),
    (r"^air (hangat|es|panas|dingin|mendidih|matang|untuk)|kaldu (ikan|daging|ayam|sapi|cair)(?!.*(bubuk|instan|blok))|air kaldu|(kulit dan )?kepala udang|karkas|sumsum|air kapur", "air"),
    (r"unsalted butter|mentega tawar|roombutter", "butter"), (r"fruit salt", "soda-kue"),
    (r"mi telur|mie telur|tang mien|tangmien", "mie-telur"), (r"mi instan|mie instan", "mie-telur"),
    (r"pewarna", "pewarna"), (r"daun pisang", "daun-pisang"), (r"petis", "petis"), (r"kerupuk|krupuk|emping", "kerupuk"),
    (r"acar udang|saeujeot", "ebi"), (r"abon", "abon"), (r"bakso ikan", "bakso-ikan"), (r"bakso", "bakso-sapi"), (r"sosis", "sosis"),
    (r"telur asin", "telur-asin"), (r"telur bebek", "telur-bebek"), (r"telur puyuh", "telur-puyuh"), (r"\btelur ayam", "telur"),
    (r"kecap ikan|nam pla|fish sauce", "kecap-ikan"),
    (r"kambing", "daging-kambing"), (r"(sapi|daging) giling(?!.*ayam)", "sapi-giling"),
    (r"tenggiri|ikan giling", "ikan-tenggiri"), (r"(filet|fillet).*(kakap|ikan|dori|gurame)|\bkakap\b", "ikan-segar"), (r"minyak ayam", "minyak"),
    (r"pacar cina|sagu mutiara", "sagu-mutiara"), (r"kolang.?kaling", "kolang-kaling"), (r"jengkol", "jengkol"),
    (r"(kelapa|cokelat|coklat).*compound|compound", "cokelat-batang"), (r"biskuit susu", "biskuit"), (r"mentega putih|shortening", "shortening"),
    (r"alpukat", "alpukat"), (r"tape singkong", "tape-singkong"), (r"kulit tahu|kembang tahu", "kulit-tahu"),
    (r"minyak zaitun|olive oil(?!/)", "minyak-zaitun"), (r"beras jagung", "jagung-manis"),
    (r"agar.?agar", "agar-agar"), (r"jelly|nutrijel", "agar-agar-jelly"), (r"minuman bubuk", "susu-bubuk"), (r"hazelnut spread|selai cokelat", "selai-cokelat"), (r"hazelnut", "almond"),
    (r"cheese spread|keju oles|selai keju", "keju"), (r"selai", None),
    (r"keluwak|kluwe?a?k", "keluwak"), (r"kecombrang|honje", "kecombrang"), (r"corn ?flakes", "cornflakes"), (r"belimbing (wuluh|sayur)", "belimbing-wuluh"),
    (r"andaliman|merica sichuan|lada szechuan", "andaliman"), (r"cuka apel|balsamic|rice vinegar", "cuka"),
    (r"nasi (putih|merah|pera)|^nasi\b|piring nasi", "nasi"), (r"es krim|ice cream", "es-krim"),
    (r"parsley kering|ketumbar kering|peterseli kering", "herba-kering"), (r"cabai merah kering", "cabai-kering"), (r"(cabai|cabe) merah bubuk", "cabai-bubuk"),
    (r"jus anggur", "anggur"), (r"jus apel", "jus-apel"), (r"ginger ale|air soda", "soda-lemon"),
]
KHUSUS_DULU = [(re.compile(p), k) for p, k in KHUSUS_DULU]

POLA = [
    (r"margarin pastry|pastry margarin|korsvet", "margarin"), (r"daun ketumbar|akar (daun )?ketumbar|cilantro|peterseli|parsley", "seledri"), (r"lokio|kucai", "daun-bawang"), (r"thousand island|salad dressing", "mayones"), (r"corn ?flakes|sereal", "oat"), (r"temu kunci", "kencur"), (r"\bmiso\b", "gochujang"), (r"\bcola\b|minuman soda|soft ?drink", "soda-lemon"), (r"\btofu\b", "tahu-sutra"), (r"ayam asap|smoked chicken", "ayam-fillet"), (r"saus spageti|italian sauce|saus italia|saus bolognese", "saus-tomat"), (r"minyak jintan", "jintan"), (r"smoked beef|beef slice|daging asap", "daging-sapi"), (r"lemak sapi", "shortening"), (r"\bsttp\b|tripoly|pengenyal", "baking-powder"), (r"bandeng|ikan gabus|\bgabus\b", "ikan-segar"), (r"kepala udang|kaldu udang|air kaldu", "air"), (r"bumbu spekuk|spekoek|bubuk kayu manis", "kayu-manis"), (r"cappuccino instan|kopi instan", "kopi-bubuk"), (r"sagu tani", "tapioka"), (r"gula batok", "gula-merah"), (r"jeruk kunci", "jeruk-nipis"), (r"tetelan", "daging-sapi"), (r"bengkuang", "buah-campur"), (r"kulit ikan|kulit tenggiri", "ikan-tenggiri"), (r"\bsuun\b", "bihun"), (r"lengkeng", "buah-kaleng"), (r"keju lembar|keju slice", "keju"),
    (r"daging has|has luar", "daging-sapi"), (r"saus inggris", "kecap-inggris"), (r"bumbu (rawon|opor|gulai|rendang|kare|kari)", "bumbu-kari"), (r"\bbabat\b|\bbabat\b", "daging-sapi"), (r"daun mengkudu|daun pepaya", "bayam"), (r"bunga bawang", "daun-bawang"), (r"kecombrang|honje", "lengkuas"), (r"oncom", "tempe"), (r"leunca", "terong"), (r"otak-otak", "ikan-tenggiri"), (r"sayuran campur|mixed vegetable", "wortel"),
    (r"keluwak|kluwek|kluwak", "kemiri"), (r"tekokak|takokak|ciplukan|cermai|gandaria|kedondong|jamblang|duwet|markisa|buah buni", "buah-campur"), (r"mlandingan|petai cina", "petai"), (r"blondo", "kelapa-parut"), (r"pegagan|daun so\b|daun melinjo", "sayur-daun"), (r"\bburus\b", "lengkuas"), (r"asam sunti|asam gelugur|cincangan asam", "asam-jawa"), (r"\brebon\b", "ebi"), (r"\bpare\b|paria", "terong"), (r"daun bay|marjoram|tarragon|\bdill\b|mixed herb|all ?spice|rosemary|thyme|basil|daun mint kering", "herba-kering"), (r"pine ?nut|macadamia", "almond"), (r"wasabi|horseradish", "mustard"), (r"tabasco", "saus-sambal"), (r"capers?|caper|pickle olive|zaitun|olive hijau|olive hitam", "buah-kaleng"), (r"umbi bit|beetroot|\bbit\b", "wortel"), (r"sirup delima|sirup maple|sirup (rasa )?strob|sirup cocopandan", "sirup-merah"), (r"double cream|krim kental|heavy cream|whipped cream", "whipping-cream"), (r"(dark|white|milk) cooking|cooking chocolate", "cokelat-batang"), (r"miyak", "minyak"), (r"(strawberry|kiwi|cranberry|grenadine|markisa|lychee|leci) (syrup|balls)|grenadine|(syrup|sirup) (markisa|strawberry|kiwi)", "sirup-merah"), (r"fruktosa|fructose", "gula-pasir"), (r"minuman (ber)?soda|soda manis", "soda-lemon"),
    (r"raspberry|blackberry|cranberry|jambu (batu|biji)|belimbing|kamboi|fruit de la passion|markisa", "buah-campur"), (r"\bemplex\b", "sp"), (r"double acting", "baking-powder"), (r"\bwafer\b", "biskuit"),
    (r"mix(ed)? vegetables?", "wortel"), (r"daging cincang|\blidah\b", "daging-sapi"), (r"cream brul+e powder", "bubuk-puding"), (r"permen karamel", "gula-pasir"), (r"coffee mocca|mocca pasta", "pasta-perisa"), (r"lychee|leci", "buah-kaleng"),
    (r"krimer|creamer", "krimer"), (r"nata de coco|\bnata\b", "nata-de-coco"), (r"probiotik|yakult", "minuman-probiotik"), (r"granola", "oat"), (r"daun suji", "daun-pandan"), (r"pepaya(?! muda)", "buah-campur"),
    (r"air pandan|jus pandan|sari pandan", "daun-pandan"), (r"cendol|dawet", "cendol"), (r"(biscoff|lotus) spread|\bspread\b", "selai-cokelat"),
    # ayam & protein
    (r"sayap ayam|chicken wing", "sayap-ayam"), (r"ceker|kaki ayam", "ceker-ayam"), (r"hati ayam|ati ampela|hati dan ampela|ampela", "hati-ayam"),
    (r"kulit ayam", "kulit-ayam"), (r"ayam (kampung )?(utuh|1 ekor)|ayam kampung|ekor ayam|^ayam\b(?!.*(fillet|filet|giling|dada|paha))(?=.*ekor)", "ayam-utuh"),
    (r"ayam giling|daging ayam giling|giling", "ayam-giling"),
    (r"(fillet|filet|fillet|fllet)|dada ayam tanpa tulang|daging ayam tanpa tulang|ayam tanpa tulang|daging dada ayam|dada ayam fillet|ayam suwir|daging ayam(?!.*paha)", "ayam-fillet"),
    (r"paha ayam|dada ayam|ayam potong|potong ayam|^ayam\b|ayam negeri|ayam broiler|ayam,", "ayam-potong"), (r"^(?!.*(kaldu|penyedap|rasa ayam|bumbu|kulit|hati|ampela|ceker)).*\bayam\b", "ayam-potong"),
    (r"daging sapi giling|sapi giling|daging giling", "sapi-giling"), (r"daging sapi|has dalam|sandung lamur|sapi", "daging-sapi"),
    (r"daging kambing|kambing", "daging-kambing"), (r"bebek|itik", "bebek"),
    (r"babi|bacon|ham\b|lard|minyak babi|angciu|arak masak", "non-halal"),
    (r"udang kering|ebi", "ebi"), (r"udang", "udang"), (r"cumi", "cumi"), (r"kerang", "kerang"), (r"kepiting", "kepiting"),
    (r"ikan teri|\bteri\b", "teri"), (r"ikan asin|jambal", "ikan-asin"), (r"tenggiri|ikan giling|daging ikan", "ikan-tenggiri"), (r"ikan tuna|tuna", "tuna"),
    (r"ikan (kakap|nila|gurame|gurami|bandeng|mas|patin|lele|tongkol|kembung|dori|salmon|baronang)|\bikan\b", "ikan-segar"),
    (r"sosis", "sosis"), (r"kornet", "kornet"), (r"bakso ikan", "bakso-ikan"), (r"bakso", "bakso-sapi"), (r"nugget", "nugget"),
    (r"telur puyuh", "telur-puyuh"), (r"telur asin", "telur-asin"), (r"telur bebek", "telur-bebek"), (r"putih telur|kuning telur|telur", "telur"),
    (r"tahu sutra|tahu jepang|egg tofu|silken", "tahu-sutra"), (r"tahu pong|tahu kopong", "tahu-pong"), (r"tahu", "tahu-putih"), (r"tempe", "tempe"),
    (r"kulit pangsit|kulit dimsum|kulit siomay|kulit wonton|kulit hakau", "kulit-dimsum"), (r"kulit lumpia|kulit risol|kulit spring roll", "kulit-lumpia"),
    (r"kulit tahu", "kulit-tahu"), (r"kulit pastel|kulit pastry|puff pastry|pastry", "puff-pastry"),
    # tepung, gula, pengembang
    (r"tepung terigu protein tinggi|protein tinggi|cakra|bread flour", "terigu-protein-tinggi"), (r"terigu protein rendah|protein rendah|kunci biru|kunci", "terigu-protein-rendah"),
    (r"terigu|tepung serbaguna|segitiga|all purpose|^tepung$", "terigu"),
    (r"tapioka|tepung kanji|kanji|aci\b|tepung sagu|sagu tani|sagu\b(?!.*mutiara)", "tapioka"), (r"sagu mutiara|mutiara", "sagu-mutiara"),
    (r"tepung beras ketan|tepung ketan|ketan putih tepung", "tepung-ketan"), (r"tepung beras", "tepung-beras"), (r"maizena|tepung jagung|cornstarch|corn starch", "maizena"),
    (r"tepung roti|panir|bread crumb|breadcrumb", "tepung-panir"), (r"tepung bumbu|tepung serba|sajiku|kobe", "tepung-bumbu"), (r"tepung hunkwe|hunkwe", "hunkwe"),
    (r"tepung custard|custard", "tepung-custard"), (r"tepung panir", "tepung-panir"), (r"tepung kentang", "tepung-kentang"), (r"oat|havermout", "oat"),
    (r"gula aren cair|gula aren air", "gula-aren-cair"), (r"gula merah|gula jawa|gula aren|gula palem|brown sugar|gula batok", "gula-merah"),
    (r"gula halus|gula tepung|icing sugar|powdered sugar", "gula-halus"), (r"gula batu", "gula-pasir"), (r"gula|sugar", "gula-pasir"), (r"madu|honey", "madu"),
    (r"garam|salt", "garam"), (r"ragi|yeast|fermipan", "ragi"), (r"baking powder|bp\b", "baking-powder"), (r"soda kue|baking soda|soda bikarbonat|bicarbonat", "soda-kue"),
    (r"\bsp\b|tbm|ovalet|pengemulsi", "sp"), (r"bread improver|improver", "bread-improver"), (r"cream of tartar|cream tartar", "cream-tartar"),
    (r"vanili|vanila|vanilla|vanilia", "vanili"), (r"pasta pandan|perisa pandan|essence pandan", "pasta-pandan"), (r"pasta|perisa|essence|esens|rhum", "pasta-perisa"),
    (r"pewarna|food colou?r|colouring", "pewarna"), (r"gelatin|gelatine", "gelatin"), (r"jelly|jeli|nutrijel|nutrijell", "agar-agar-jelly"),
    (r"bubuk puding|puding instan|puding bubuk|bubuk pudding|pudding", "bubuk-puding"), (r"agar.?agar|agar bubuk", "agar-agar"),
    # susu & lemak
    (r"susu evaporasi|evaporated|susu evap", "susu-evaporasi"), (r"kental manis|skm|susu kental", "skm"), (r"susu bubuk|susu tepung|milk powder", "susu-bubuk"),
    (r"whipping cream|whip cream cair|heavy cream|cooking cream|krim kental|krim cair|fresh cream|thickened cream", "whipping-cream"),
    (r"whip.* bubuk|whipped cream bubuk|bubuk whip", "whip-bubuk"), (r"whipped cream|whip cream", "whipping-cream"),
    (r"cream cheese|krim keju", "cream-cheese"), (r"mozzarella|mozarella|mozarela", "mozzarella"), (r"parmesan|parmigiano", "parmesan"),
    (r"keju|cheddar|cheese", "keju"), (r"yogh?urt|yoghurt", "yogurt"),
    (r"susu|milk", "susu-cair"), (r"santan|coconut milk|kara\b", "santan"),
    (r"blueberry (kaleng|kalengan|filling)", "buah-kaleng"), (r"tepung bakpao|tepung pao", "terigu"), (r"bubuk tiramisu", "cokelat-bubuk"), (r"vla instan", "tepung-custard"), (r"saus charsiew|saus char siu|charsiu sauce", "saus-charsiew"), (r"crab ?stick|kani", "crab-stick"), (r"aonori|\bnori\b", "nori"), (r"saus mentai", "mayones"), (r"amoniak", "baking-powder"), (r"haiwong", "terigu"), (r"butter blend", "butter-blend"), (r"fruit powder", "susu-bubuk"), (r"butter|mentega tawar|unsalted|mentega asli|roombutter|wijsman", "butter"), (r"margarin|mentega|blueband|palmia|forvita", "margarin"),
    (r"minyak wijen|sesame oil", "minyak-wijen"), (r"minyak zaitun|olive oil", "minyak-zaitun"), (r"shortening|mentega putih|white butter", "shortening"),
    (r"minyak|oil", "minyak"),
    # bumbu basah & kering
    (r"bawang putih bubuk|garlic powder", "bawang-putih-bubuk"), (r"bawang putih|garlic|bawang ptih", "bawang-putih"),
    (r"bawang merah goreng|bawang goreng", "bawang-goreng"), (r"bawang merah|shallot|brambang", "bawang-merah"), (r"bawang bombay|bombay|bawang bombai|onion|bombai", "bawang-bombay"),
    (r"bawang prei|daun bawang|prei|leek|loncang", "daun-bawang"),
    (r"cabai rawit|cabe rawit|rawit|cengek", "cabai-rawit"), (r"cabai hijau|cabe hijau", "cabai-hijau"),
    (r"cabai merah besar|cabe merah besar|cabai besar|cabai merah tanjung", "cabai-merah-besar"),
    (r"cabai kering|cabe kering", "cabai-kering"), (r"cabai bubuk|cabe bubuk|bubuk cabai|chili powder|paprika bubuk|cayenne|chili flakes|cabai giling kering", "cabai-bubuk"),
    (r"cabai|cabe|chili|lombok", "cabai-merah"),
    (r"kemiri|candlenut", "kemiri"), (r"ketumbar|coriander", "ketumbar"), (r"jintan|jinten|cumin", "jintan"),
    (r"merica|\blada\b|pepper", "merica"), (r"pala\b|nutmeg", "pala"), (r"kayu manis|cinnamon", "kayu-manis"), (r"cengkih|cengkeh|clove", "cengkih"),
    (r"bunga lawang|pekak|star anise|adas bintang", "bunga-lawang"), (r"kapulaga|cardamom", "kapulaga"), (r"adas manis|adas", "adas"),
    (r"lengkuas|laos|galangal", "lengkuas"), (r"kunyit|kunir|turmeric", "kunyit"), (r"jahe|ginger", "jahe"), (r"kencur", "kencur"),
    (r"serai|sereh|sere|lemongrass", "serai"), (r"daun jeruk|jeruk purut", "daun-jeruk"), (r"daun salam|salam", "daun-salam"), (r"daun pandan|pandan", "daun-pandan"),
    (r"daun kunyit", "daun-salam"), (r"kemangi|selasih|basil", "kemangi"), (r"daun mint|mint", "daun-mint"), (r"daun ketumbar|cilantro|parsley|peterseli|oregano|thyme|rosemary|daun basil kering|italian|bumbu italia|herbs|dried", "herba-kering"),
    (r"seledri|celery|sledri", "seledri"),
    (r"terasi|belacan", "terasi"), (r"asam jawa|asem jawa|air asam|asam kandis|asam gelugur|belimbing wuluh|belimbing sayur", "asam-jawa"),
    (r"kecap manis", "kecap-manis"), (r"kecap asin|soy sauce|kecap jepang|shoyu", "kecap-asin"), (r"kecap inggris|worcester", "kecap-inggris"),
    (r"kecap ikan|fish sauce|nam pla", "kecap-ikan"), (r"saus tiram|oyster", "saus-tiram"), (r"saus teriyaki|teriyaki", "saus-tiram"), (r"hoisin|saus hoi sin|tauco|taoco", "saus-tiram"),
    (r"saus (sambal|cabai|cabe)|sambal botol|sambal sachet|sriracha|chili sauce|saus pedas", "saus-sambal"), (r"saus tomat|tomato sauce|ketchup|saos tomat|tomat pasta|pasta tomat|tomato paste|puree tomat", "saus-tomat"),
    (r"saus barbe?que|bbq", "saus-tomat"), (r"mustard|moster", "mustard"), (r"mayo|mayones|mayonaise|mayonnaise", "mayones"),
    (r"saus karamel|caramel sauce|saus caramel", "saus-karamel"), (r"saus cokelat|chocolate sauce", "cokelat-batang"),
    (r"cuka|vinegar", "cuka"), (r"angkak", "pewarna"), (r"arak|ang ciu|angciu|rice wine|mirin|sake|shaoxing", "non-halal"), (r"minyak bawang", "minyak"),
    (r"kaldu blok|kaldu ayam blok|bouillon|kaldu kotak|knorr blok|kaldu sapi blok", "kaldu-blok"),
    (r"kaldu instan|kaldu bubuk|kaldu ayam bubuk|penyedap|royco|masako|kaldu jamur|kaldu sapi bubuk|vetsin|msg|micin|ajinomoto|sasa|raja rasa|bumbu instan", "kaldu-bubuk"),
    (r"air kaldu|kaldu ayam|kaldu sapi|kaldu|stock|kuah kaldu", "air"),
    (r"bumbu kari|kari bubuk|bubuk kari|curry", "bumbu-kari"), (r"pasta tom ?yum|tom yam", "pasta-tomyum"), (r"gochujang", "gochujang"),
    (r"wijen|sesame", "wijen"), (r"petis", "petis"), (r"ebi", "ebi"), (r"kacang mete|mete|mede|cashew", "kacang-mete"), (r"kacang tanah|kacang goreng|peanut", "kacang-tanah"),
    (r"kacang almond|almond", "almond"), (r"kenari|walnut|pecan", "kenari"), (r"hazelnut|nutella|selai cokelat|choco spread|chocolate spread", "selai-cokelat"),
    (r"pistachio|pistachio paste", "selai-pistachio"), (r"selai kacang|peanut butter", "selai-kacang"), (r"selai|jam\b|marmalade|marmalade", "selai-buah"), (r"kismis|raisin", "kismis"),
    (r"cokelat bubuk|coklat bubuk|bubuk cokelat|bubuk coklat|cocoa powder|cocoa", "cokelat-bubuk"),
    (r"meses|mesis|sprinkle|chocochip|choco chip|chocolate chip", "meses"),
    (r"dark (cooking )?chocolate|cokelat batang|coklat batang|cooking chocolate|cokelat masak|coklat masak|compound|dcc|cokelat leleh|coklat leleh|white chocolate|cokelat putih|coklat putih|cokelat|coklat|chocolate", "cokelat-batang"),
    (r"milo|ovaltine", "milo"), (r"kopi instan|nescafe|kopi bubuk|kopi hitam|bubuk kopi|espresso|kopi", "kopi-bubuk"),
    (r"thai ?tea|teh thai", "teh-thai"), (r"matcha|green tea", "matcha"), (r"teh|tea", "teh-celup"), (r"taro bubuk|bubuk taro", "bubuk-taro"),
    (r"biscoff|lotus", "biskuit"), (r"oreo", "biskuit-oreo"), (r"regal|marie|biskuit|crackers|cracker|graham", "biskuit"),
    (r"chia", "chia-seed"), (r"es batu|es serut|es krim|ice cream|ice cube", "es-batu"),
    # sayur & buah
    (r"kentang", "kentang"), (r"wortel|carrot", "wortel"), (r"buncis", "buncis"), (r"kacang panjang", "kacang-panjang"), (r"kacang polong|polong|ercis|peas", "kacang-polong"),
    (r"kacang merah|red bean|kidney", "kacang-merah"), (r"kacang hijau|mung", "kacang-hijau"), (r"kacang kedelai|kedelai", "kacang-merah"),
    (r"jamur kuping", "jamur-kuping"), (r"jamur shitake|shiitake|shitake|jamur hioko", "jamur-shitake"), (r"jamur kancing|champignon|jamur merang|jamur tiram|jamur enoki|enoki|jamur", "jamur"),
    (r"brokoli|broccoli", "brokoli"), (r"kembang kol|bunga kol|cauliflower", "kembang-kol"), (r"kol|kubis|cabbage", "kol"),
    (r"sawi putih|sawi sendok|pakcoy|pak choy|bok ?choy|caisim|sawi hijau|sawi|kailan|kai lan|choy sum", "sawi"), (r"bayam|spinach", "bayam"), (r"kangkung", "kangkung"),
    (r"daun singkong", "daun-singkong"), (r"labu siam", "labu-siam"), (r"labu kuning|waluh|pumpkin", "labu-kuning"), (r"terong|terung|eggplant", "terong"),
    (r"tomat|tomato", "tomat"), (r"timun|ketimun|mentimun|cucumber|acar", "timun"), (r"selada|lettuce|lollo|romaine", "selada"), (r"tauge|taoge|toge|kecambah", "tauge"),
    (r"paprika|bell pepper", "paprika"), (r"jagung manis|jagung pipil|jagung|corn", "jagung-manis"), (r"zucchini|zuchini|zukini", "zukini"), (r"asparagus", "asparagus"),
    (r"rebung", "rebung"), (r"nangka muda|gori", "nangka-muda"), (r"pepaya muda", "pepaya-muda"), (r"melinjo|daun melinjo", "melinjo"), (r"petai|pete", "petai"), (r"jengkol", "jengkol"),
    (r"lobak", "lobak"), (r"bengkuang", "buah-campur"), (r"daun pepaya|daun katuk|katuk|daun kemangi", "sayur-daun"),
    (r"ubi ungu", "ubi-ungu"), (r"ubi|ketela rambat|singkong|ketela pohon|cassava", "singkong"), (r"talas|kimpul", "kimpul"), (r"tape|tapai", "tape-singkong"),
    (r"pisang kepok", "pisang-kepok"), (r"pisang raja|pisang tanduk|pisang uli", "pisang-raja"), (r"pisang", "pisang-ambon"),
    (r"nanas|nenas|pineapple", "nanas"), (r"apel|apple", "apel"), (r"jeruk nipis|jeruk limau|limau|jeruk sambal|lime", "jeruk-nipis"), (r"lemon", "lemon"),
    (r"jeruk|orange", "jeruk-manis"), (r"mangga muda", "mangga-muda"), (r"mangga|mango", "mangga"), (r"stroberi|strawberry|strawberi", "stroberi"),
    (r"blueberry|blueberi|bluberi", "blueberry"), (r"anggur|grape", "anggur"), (r"kiwi", "kiwi"), (r"melon|blewah", "melon"), (r"semangka|watermelon", "melon"),
    (r"buah naga|dragon", "buah-naga"), (r"alpukat|avokad|avocado", "alpukat"), (r"durian", "durian"), (r"nangka|jackfruit", "nangka"), (r"sirsak|soursop", "sirsak"),
    (r"leci|lychee|lengkeng|longan", "buah-kaleng"), (r"kelapa muda", "kelapa-muda"), (r"air kelapa", "air-kelapa"), (r"kelapa parut|kelapa|coconut", "kelapa-parut"),
    (r"buah kaleng|koktail|cocktail|peach|persik|cherry|ceri", "buah-kaleng"), (r"buah", "buah-campur"), (r"kurma", "kismis"),
    # karbo & lain
    (r"beras ketan|ketan", "beras-ketan"), (r"nasi|beras", "beras"), (r"spageti|spaghetti|fettuccine|fettucine|linguine|penne|fusilli|pasta(?! (pandan|perisa|tomat|tom))|lasagna|lasagne", "pasta-kering"),
    (r"makaroni|macaroni", "makaroni"), (r"mi telur|mie telur|mi kering|mie kering|egg noodle|ramen|mie|mi\b|noodle", "mie-telur"), (r"bihun|soun|sohun|vermicelli", "bihun"),
    (r"kwetiau|kwetiaw|kwe tiau|rice noodle", "mi-beras"), (r"roti tawar|bread|roti", "roti-tawar"), (r"tortilla", "tortilla"), (r"kerupuk|krupuk|emping", "kerupuk"),
    (r"daun pisang", "daun-pisang"), (r"air|water", "air"),
]
POLA = [(re.compile(p), k) for p, k in POLA]

def cari_key(nama):
    n = re.sub(r"\(.*?\)", " ", nama.lower())
    n = n.split(",")[0] if not re.match(r"^\s*(ayam|telur)", n) else n
    for p, k in KHUSUS_DULU:
        if p.search(n):
            if k: return k
            break
    for p, k in POLA:
        if p.search(n): return k
    return None

def ke_jumlah(key, q, sat, satuan_bahan):
    """Konversi ke satuan bahan. None bila 'secukupnya'."""
    if q is None: return None
    if sat is None:
        sat = {"butir": "butir", "buah": "buah", "pcs": "buah", "lembar": "lembar"}.get(satuan_bahan, "buah")
    khusus = KHUSUS.get(key, {})
    if sat in khusus: return q * khusus[sat]
    if sat in ("sdm", "sdt") and satuan_bahan in ("gram", "ml"):
        i = 0 if sat == "sdm" else 1
        return q * ((15, 5) if satuan_bahan == "ml" else SENDOK.get(key, (12, 4)))[i]
    if satuan_bahan in ("gram", "ml"):
        if sat in UMUM: return q * UMUM[sat]
        if sat in ("bungkus",): return q * 10
        if sat in ("buah", "butir", "potong", "keping", "batang", "lembar", "siung", "cm", "ruas", "ikat", "kaleng", "ekor", "kotak", "papan", "blok"): return q * {"buah": 50, "butir": 10, "potong": 50, "keping": 10, "batang": 10, "lembar": 2, "siung": 5, "cm": 8, "ruas": 10, "ikat": 200, "kaleng": 300, "ekor": 1000, "kotak": 200, "papan": 250, "blok": 10}[sat]
    if satuan_bahan in ("butir", "buah", "pcs", "lembar"):
        if sat in ("g", "kg", "ml", "l", "sdm", "sdt"):
            g = q * UMUM[sat]
            return g / 50 if satuan_bahan == "buah" else g / 55 if satuan_bahan == "butir" else g / 10
        return q
    return q
