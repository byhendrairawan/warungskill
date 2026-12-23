"""Ubah file resep antara (.txt) jadi modul TS resep WarungSkill.
Pakai: python3 buat_ts.py <file.txt> <sumber-slug> <NAMA_EXPORT> <out.ts> [--laporan]
"""
import re, sys, json, math, os
sys.path.insert(0, os.path.dirname(__file__))
from peta_bahan import urai, cari_key, ke_jumlah

REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data")

def baca_bahan():
    satuan = {}; harga = {}
    for f in ("bahan.ts", "bahan-tambahan.ts"):
        p = os.path.join(REPO, f)
        if not os.path.exists(p): continue
        t = open(p).read()
        for m in re.finditer(r'b\("([^"]+)",\s*"[^"]*",\s*"(\w+)",\s*([\d.]+),\s*(\d+)', t):
            satuan[m.group(1)] = m.group(2); harga[m.group(1)] = float(m.group(4)) / float(m.group(3))
    return satuan, harga

def slug_lama():
    s = set()
    for f in os.listdir(REPO):
        if f.startswith("resep") and f.endswith(".ts"):
            s |= set(re.findall(r'slug:\s*"([^"]+)"', open(os.path.join(REPO, f)).read()))
    return s

def slugify(n):
    n = n.lower().replace("&", " dan ")
    n = re.sub(r"[^a-z0-9]+", "-", n).strip("-")
    return n

SECUKUPNYA = {"garam": 5, "merica": 2, "gula-pasir": 10, "kaldu-bubuk": 5, "minyak": 30, "es-batu": 500, "cabai-bubuk": 3,
              "bawang-goreng": 10, "daun-bawang": 10, "seledri": 5, "wijen": 5, "keju": 30, "meses": 20, "saus-sambal": 30,
              "saus-tomat": 30, "mayones": 30, "kecap-manis": 20, "margarin": 15, "tepung-panir": 50, "terigu": 20, "tapioka": 20,
              "jeruk-nipis": 1, "cokelat-batang": 30, "gula-halus": 10, "kemangi": 5, "daun-jeruk": 2}

def kemasan_default(kat, hasil, sat, nama=""):
    s = sat.lower()
    if re.search(r"soto|\bsup\b|\bsop\b|rawon|bakso|mi ayam|mie ayam|pindang|asem-asem|bubur", nama.lower()) and kat == "makanan-berat": return [["kemasan-mangkuk", hasil]]
    if s in ("botol", "toples"): return [["kemasan-cup-kecil", hasil], ["kemasan-stiker", hasil]]
    if kat == "minuman": return [["kemasan-cup", hasil], ["kemasan-sedotan", hasil]]
    if kat == "dessert" and s in ("cup", "porsi", "gelas", "mangkuk"): return [["kemasan-cup-kecil", hasil], ["kemasan-sendok", hasil]]
    if kat == "makanan-berat": return [["kemasan-box-nasi", hasil]] if s in ("porsi", "box") else [["kemasan-mika", max(1, math.ceil(hasil / 4))]]
    if kat == "frozen": return [["kemasan-plastik-klip", max(1, math.ceil(hasil / 10))], ["kemasan-stiker", max(1, math.ceil(hasil / 10))]]
    if s in ("porsi", "box", "potong", "slice", "mangkuk"): return [["kemasan-box-kecil", hasil]]
    if s in ("loyang", "toples", "pak"): return [["kemasan-mika", hasil], ["kemasan-stiker", hasil]]
    if s in ("cup", "gelas"): return [["kemasan-cup-kecil", hasil]]
    return [["kemasan-mika", max(1, math.ceil(hasil / 6))], ["kemasan-stiker", max(1, math.ceil(hasil / 6))]]

PANAS = r"masak|rebus|goreng|kukus|panggang|oven|tumis|didih|panaskan|sangrai|bakar|grill|ungkep|presto|teflon|wajan|panci"
# "bawang goreng", "nasi goreng", dan sejenisnya adalah nama bahan, bukan langkah menggoreng.
NAMA_GORENG = r"\b(bawang(?: merah| putih)?|nasi|mi|mie|bihun|kwetiau|kacang(?: tanah| mete)?|ayam|tahu|tempe|telur|kerupuk|minyak|penggorengan) goreng\b|\bpemanggang roti\b"
ALAT_KATA = [("panci", r"\brebus|didih|\bpanci\b|ungkep|presto|\b(masak|panaskan|hangatkan|larutkan)\b[^.]*\b(susu|santan|air|krim|kuah|gula|kaldu|cuka)\b|\bau bain marie|di atas air panas|lelehkan cokelat"),
             ("wajan", r"goreng|tumis|\bwajan\b|sangrai"),
             ("kukusan", r"kukus"), ("oven", r"\boven\b"), ("loyang", r"loyang|cetakan"),
             ("blender", r"blender|\bjus kan\b"), ("mixer", r"\bmixer\b|kocok[^.]*(mengembang|pucat|kaku|puncak|creamy|jejak|putih)"), ("teflon", r"teflon|anti ?lengket"),
             ("ulekan", r"\bulek|\bcobek|haluskan|tumbuk|geprek"), ("saringan", r"\bsaring|tiriskan|serok"), ("panggangan", r"\bbakar\b|\bgrill|panggangan|bara"),
             ("rice-cooker", r"rice cooker|magic com"), ("shaker", r"shaker|kocok dalam")]

def alat(langkah, kat, panas):
    t = re.sub(NAMA_GORENG, " ", " ".join(langkah).lower()); a = []
    if panas: a.append("kompor")
    for k, p in ALAT_KATA:
        if re.search(p, t): a.append(k)
    if "oven" in a and "panggangan" in a and not re.search(r"panggangan|\bbakar\b|bara", t): a.remove("panggangan")
    if "oven" not in a and re.search(r"\bpanggang\b", t) and "teflon" not in a:
        a.append("oven" if kat in ("kue-manis", "roti") else "panggangan")
    if "blender" in a and "ulekan" in a and not re.search(r"\bulek|cobek|tumbuk|geprek", t): a.remove("ulekan")
    if "teflon" in a and "panggangan" in a and not re.search(r"grill|panggangan|bara", t): a.remove("panggangan")
    if not {"wajan", "panci", "kukusan", "oven", "teflon", "panggangan", "rice-cooker"} & set(a) and panas: a.append("panci")
    if panas or "blender" not in a: a.append("baskom")
    if panas: a.append("spatula")
    if kat in ("kue-manis", "roti") or "oven" in a: a.append("timbangan")
    return list(dict.fromkeys(a))

def baca(path):
    resep = []; cur = None
    for raw in open(path):
        line = raw.rstrip("\n")
        if line.startswith("# "):
            p = [x.strip() for x in line[2:].split("|")]
            nama, kat, emoji, hs, dur = p[:5]
            m = re.match(r"([\d.]+)\s*(.*)", hs)
            cur = {"nama": nama, "kategori": kat, "emoji": emoji, "hasil": int(float(m.group(1))), "satuan": m.group(2) or "porsi",
                   "durasi": int(dur), "A": [], "L": [], "T": [], "D": "", "slug": p[5] if len(p) > 5 and p[5] else None}
            resep.append(cur)
        elif cur and len(line) > 2 and line[1] == ":" and line[0] in "ALTD":
            v = line[2:].strip()
            if line[0] == "D": cur["D"] = v
            else: cur[line[0]].append(v)
    return resep

def bulat(x, ke=500): return int(math.ceil(x / ke) * ke)

def bersih_q(x, satuan):
    if satuan in ("gram", "ml"):
        return int(round(x)) if x >= 5 else round(x, 1)
    return round(x, 2) if x < 1 else (int(round(x)) if abs(x - round(x)) < .05 else round(x, 1))

def proses(r, satuan, harga, gagal):
    bahan = {}; nonhalal = False
    for a in r["A"]:
        if re.match(r"^[^\d±½¼¾].*:$", a): continue  # judul bagian, mis. "Isian:"
        if re.match(r"^\s*(\[|bahan\b|isi\b|saus\b|topping\b|lapisan\b|kuah\b|bumbu halus\b|bumbu\b|sambal\b|pelengkap\b|olesan\b|adonan\b|vla\b|fla\b)[^,]*:\s*$", a.lower()):
            continue
        q, sat, nama = urai(a)
        key = cari_key(nama if nama else a)
        if key is None: gagal.append((r["nama"], a, "tidak dikenal")); continue
        if key == "air": continue
        if key == "non-halal": nonhalal = True; key = "daging-babi" if re.search(r"babi|bacon|ham", a.lower()) else None
        if key is None: continue
        if key not in satuan: gagal.append((r["nama"], a, "key baru: " + key)); continue
        jml = ke_jumlah(key, q, sat, satuan[key])
        if key in ("teh-thai", "kopi-bubuk", "teh-celup", "matcha", "teh-premium", "milo") and sat in ("ml", "l", "gelas", "cup") and q:
            ml = q * {"ml": 1, "l": 1000, "gelas": 200, "cup": 220}[sat]
            jml = ml / 200 if satuan[key] == "pcs" else ml / 20
        if jml is None:
            jml = SECUKUPNYA.get(key)
            if key == "minyak" and re.search(r"goreng|menggoreng", a.lower()): jml = 200
            if jml is None: continue
        if key == "santan" and jml >= 250 and "santan-segar" in satuan: key = "santan-segar"
        bahan[key] = bahan.get(key, 0) + jml
    return bahan, nonhalal

def main():
    src, sumber, nama_export, out = sys.argv[1:5]
    satuan, harga = baca_bahan(); lama = slug_lama(); gagal = []; hasil = []; dipakai = set()
    # slug yang sudah dipakai file ini sendiri tidak dihitung bentrok
    if os.path.exists(out): lama -= set(re.findall(r'slug:\s*"([^"]+)"', open(out).read()))
    for r in baca(src):
        bahan, nh = proses(r, satuan, harga, gagal)
        kem = kemasan_default(r["kategori"], r["hasil"], r["satuan"], r["nama"])
        masak = [l for l in r["L"] if not l.lower().startswith("penyajian")]
        teks = " ".join(masak).lower()
        panas = bool(re.search(PANAS, teks))
        menit = sum(int(m) for m in re.findall(r"@(\d+)", " ".join(r["L"])))
        menit_masak = max(menit, 10 if panas else 0)
        gas = 0 if not panas else max(500, bulat(menit_masak * (110 if re.search(r"oven|panggang", teks) else 70)))
        biaya = sum(harga[k] * q for k, q in bahan.items()) + sum(harga.get(k, 0) * q for k, q in kem) + gas
        hpp = biaya / r["hasil"]
        hj = max(1000, bulat(hpp / (1 - .5)))
        slug = r["slug"] or slugify(r["nama"])
        base = slug; i = 2
        while slug in lama or slug in dipakai:
            slug = f"{base}-{sumber}" if i == 2 else f"{base}-{i}"; i += 1
        dipakai.add(slug)
        kes = "Sedang" if len(r["L"]) > 7 or (r["kategori"] in ("roti",) ) else "Mudah"
        desk = r["D"] or f"Resep {r['nama']} untuk {r['hasil']} {r['satuan']}, siap dihitung modal dan harga jualnya."
        hasil.append({
            "slug": slug, "nama": r["nama"], "kategori": r["kategori"], "emoji": r["emoji"], **({"nonHalal": True} if nh else {}),
            "sumber": sumber, "deskripsi": desk, "kesulitan": kes, "durasiMenit": max(r["durasi"], bulat(menit, 5)), "hasil": r["hasil"], "satuan": r["satuan"],
            "hargaJual": hj, "hargaPasar": [max(500, bulat(hj * .8)), bulat(hj * 1.4)], "gasPerMasak": gas,
            "bahan": [[k, bersih_q(q, satuan[k])] for k, q in bahan.items()], "kemasan": kem,
            "alat": alat(masak, r["kategori"], panas), "bahanAsli": r["A"], "langkah": r["L"], "tips": r["T"],
            "_hpp": round(hpp),
        })
    if "--laporan" in sys.argv or gagal:
        print(f"{len(hasil)} resep, {len(gagal)} baris bahan gagal", file=sys.stderr)
        for g in gagal: print("  ", g, file=sys.stderr)
    if "--laporan" in sys.argv:
        for h in hasil: print(f"  {h['slug']}: HPP {h['_hpp']} jual {h['hargaJual']} gas {h['gasPerMasak']} alat {h['alat']}", file=sys.stderr)
    if "--kering" in sys.argv: return
    with open(out, "w") as f:
        f.write(f"// Dibuat otomatis dari ebook \"{sumber}\" (scripts/resep-dari-ebook). Takaran bahan dari ebook, langkah ditulis ulang.\n")
        f.write('import { buat } from "./resep-util";\n\n')
        f.write(f"export const {nama_export} = buat([\n")
        for h in hasil:
            h = {k: v for k, v in h.items() if not k.startswith("_")}
            f.write("  " + json.dumps(h, ensure_ascii=False) + ",\n")
        f.write("]);\n")

main()
