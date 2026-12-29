"""Bangun src/data/materi.ts dari daftar file Google Drive "Materi e-Course".

Pakai: python3 scripts/materi-dari-drive.py drive.json > src/data/materi.ts
drive.json = larik [{id, mimeType, title, parentId, fileSize}] hasil pencarian Drive
untuk semua file di bawah folder "Materi e-Course". Semua file harus dibagikan
"siapa saja yang punya link" agar bisa diputar di app.
"""
import json, re, sys

FOLDER = "application/vnd.google-apps.folder"

# slug, judul, kelompok, ringkas, folder akar
KELAS = [
    ("ayam-geprek", "Kursus Bisnis Ayam Geprek", "kursus", "Resep ayam geprek crispy, tips bisnis, caption siap pakai, dan desain spanduk.", "1MOMkUv6Fbdie3gI29ID6uHslEHKYt9d5"),
    ("dimsum", "Kursus Bisnis Dimsum Kekinian", "kursus", "Kulit dimsum, hakau, kwotie, bapao, sampai saus charsiew. Video lengkap 3 bagian.", "1KR42biq1dlZtXDRIVpIogOvae4Yl-6ij"),
    ("pentol", "Kursus Bisnis Juragan Pentol", "kursus", "Aneka varian pentol, sambal dan saus, cara penyajian, sampai tips bisnisnya.", "1r4OYDWqZCCZyfsaf27Mj8ZgKR7JBW4GK"),
    ("bebek-madura", "Bisnis Bebek Madura & Bumbu Ireng", "kursus", "Bumbu hitam khas Madura dan saus pendampingnya.", "1Yt18gWXd8Aqgw-ej99vovQPdEoOLdvUT"),
    ("bakso-mie-ayam", "Bisnis Bakso & Mie Ayam", "kursus", "Video bonus membuat chicken roll untuk pelengkap bakso dan mie ayam.", "1iW3RImezgvBd62sUGDIVyegLMyKB9Jin"),
    ("jajanan-laris", "Bisnis Kuliner Jajanan Laris", "kursus", "Cireng isi dan combro ranjau, jajanan modal kecil yang laris.", "1AfDvBnhHSBDTTM7_LmCgkUQIrUkH531x"),
    ("minuman-kesehatan", "Minuman Kesehatan", "kursus", "Jamu kunyit asam dan wedang sirih versi godok.", "1czDLhChbHTrbtFRACpMRDrXRMAihJ4Jf"),
    ("nasi-goreng", "100 Resep Nasi Goreng", "resep", "Seratus variasi nasi goreng dari rumahan sampai ala resto.", "1BsfhdEpB1WU01sTenedLVdngBOmFVHPv"),
    ("ayam-populer", "108 Resep Masakan Ayam Populer", "resep", "Olahan ayam yang paling sering dicari pembeli.", "1c7ZlvCD5OCUyxDp9ayq3jV5DMXBu78QO"),
    ("sambal-saus", "Koleksi Resep Sambal & Saus", "resep", "Sambal dan saus andalan untuk melengkapi menu jualan.", "1fT3PpU665YFNPeAilbinFa48tbh6xPns"),
    ("frozen-food", "20 Resep Home Made Frozen Food", "resep", "Frozen food rumahan yang awet dan gampang dijual ulang.", "1Kjik7GIqFCHlaFpFVPUg39xnQLLecuo8"),
    ("pempek", "21 Resep Pempek & Masakan Palembang", "resep", "Pempek autentik dan masakan khas Wong Kito.", "1mlOhVRJKkm_5Zz5OzOcEMXfU3gTzfryc"),
    ("puding", "Puding Pedia", "resep", "Kartu resep puding dan cendol, plus tips anti gagal dan hitung HPP.", "1z83zYKGwdwlyEW6AUy0XR6k8o2elMBdO"),
    ("kue-cake", "100 Resep Kue & Cake Populer", "resep", "Kue dan cake yang laris untuk pesanan dan hampers.", "19Y1j3woy1kFxseJuHsDRK0gZap5_UPFk"),
    ("dessert", "65 Resep Dessert, Cookies & Kue Manis", "resep", "Dessert kekinian, cookies, dan kue manis.", "1eFGSYlgPF0VlpfgDHDqXcXUGjWuaWqxp"),
    ("kue-kering", "50 Resep Kue Kering", "resep", "Kue kering untuk Lebaran, Natal, dan hampers.", "1NfUw0_6axXP7SDdktaubw8uGlTUStZXB"),
    ("roti", "60 Resep Roti", "resep", "Roti manis, roti tawar, dan roti isi dari ahli bakery.", "1mv9-MHK5GETMlUooWy8znTEY_G5UFItM"),
    ("martabak-manis", "25 Resep Martabak Manis", "resep", "Martabak manis lembut dan praktis.", "1ZBqAZil-08Mlc48op58MJFCcAvtOFHSs"),
    ("blueprint", "Blueprint Usaha Kuliner Laris Manis", "bisnis", "Peta lengkap memulai dan membesarkan usaha kuliner.", "1VeYgZG9ZTQryY-aeIpkAGtyW889rdOZ_"),
    ("dari-dapur-ke-duit", "Dari Dapur ke Duit", "bisnis", "Ebook ringkas mengubah masakan rumah jadi penghasilan.", "@1ABahQYaiBQ37JgOVCWXHVKQORiUC4VyQ"),
    ("food-delivery", "Food Delivery Mastery", "bisnis", "Daftar GoFood & GrabFood, optimasi halaman toko, rating, dan strategi promo.", "1byRxq8F0ZtfrNdcdkwkbYdBWcDP7ZKFw"),
    ("marketing", "Marketing & Penjualan", "bisnis", "Positioning, diferensiasi, media sosial, iklan, dan cara menjual.", "16MDxsCltRi7BExUz6QMPsVuGNF3IWdQe"),
    ("branding", "Branding Usaha Kuliner", "bisnis", "100 ide nama dan cara mengevaluasi produk yang pas dijual.", "11R1PFs6sXC4nvm51Y7v3rRQc8orQ2_AQ"),
    ("foodiz", "Foodiz Fasttrack", "bisnis", "Model bisnis, vendor, SOP pembelian, dan cara naikkan omzet.", "1lvmvIHCr2shLTDKUzYm3ga8Qnr4cZUN-"),
    ("sop", "SOP Usaha Kuliner", "bisnis", "Rekaman audio tentang standar kerja dapur.", "1sgwVDNFt1jUjPl_5vmfwUa3345088G3U"),
]

# Dokumen training geprek: isinya sudah jadi kelas "training-ayam-geprek" (src/data/materi-geprek.ts) dan memuat nomor telepon pihak lain.
LEWATI = {"Training Online Bisnis Ayam Geprek.docx", "FOOD DELIVERY MASTERY.txt", "CLOSING - Kursus Bisnis Juragan Pentol(1).mp4", "Sertifikat_KulinerLaris.pdf"}
JUDUL_BAGIAN = {"PART 1": "Bagian 1: Dimsum kukus, rebus & goreng", "PART 2": "Bagian 2: Hakau, kwotie & pangsit", "PART 3": "Bagian 3: Bapao, mantau & charsiew",
                "SPANDUK BISNIS AYAM GEPREK": "Desain spanduk", "new folder1": "Materi lanjutan"}


def jenis(m, t):
    if m.startswith("video/"): return "video"
    if m.startswith("audio/"): return "audio"
    if m.startswith("image/"): return "gambar"
    if m == "application/pdf": return "pdf"
    if "zip" in m: return "zip"
    return "dokumen"


def huruf(s):
    # Huruf kapital semua -> Kapital Tiap Kata
    return " ".join(w.capitalize() if w.isupper() and len(w) > 2 else w for w in s.split())


GANTI = {
    "Salinan 2 x 1 meter 2-01.jpg": "Spanduk 2 x 1 meter", "Salinan spanduk ye-01.jpg": "Spanduk versi 2", "spanduk ye-01.jpg": "Spanduk versi 1",
    "Desain 5.jpg": "Desain promosi 5 (versi 2)", "Desain 9.jpg": "Desain promosi 9 (versi 2)",
    "Kaki ayam Dimsu-WPS Office.pdf": "Resep ceker ayam dimsum", "Membuat Isian B-WPS Office.pdf": "Resep isian bapao",
    "Bapao Ayam Char-WPS Office.pdf": "Resep bapao ayam charsiew", "Ayam Charsiew bapao-WPS Office.pdf": "Resep ayam charsiew",
    "bapao _ mantau-WPS Office.pdf": "Resep bapao & mantau", "Dimsum Goreng-WPS Office.pdf": "Resep dimsum goreng",
    "Dimsum Kukus-WPS Office.pdf": "Resep dimsum kukus", "Dimsum Rebus-WPS Office.pdf": "Resep dimsum rebus",
    "Persiapan Bahan-WPS Office.pdf": "Persiapan bahan", "Kumpulan_15_Resep_Dimsum.pdf": "Kumpulan 15 resep dimsum",
    "Resep Dimsum Ayam": "Kartu resep dimsum ayam", "DIMSUM PART 1.jpg": "Sampul bagian 1", "DIMSUM PART 2.jpg": "Sampul bagian 2",
    "Premium Dimsum D2-20210604T022003Z-001.zip": "File resep premium dimsum (ZIP)",
    "Blueprint-Usaha-Kuliner-Laris-Manis-warungskill.pdf": "Blueprint Usaha Kuliner Laris Manis (ebook)",
    "Dari-Dapur-ke-Duit-Ebook.pdf": "Dari Dapur ke Duit (ebook)", "Caption Facebook _ instagram1-1.docx": "Caption Facebook & Instagram",
    "Caption ayam geprek.docx": "Caption ayam geprek", "SPANDUK BISNIS AYAM GEPREK-20210818T171348Z-001.zip": "Semua desain spanduk (ZIP)",
    "Template_Promosi.pdf": "Template promosi", "100_Ide_Nama_Branding.pdf": "100 ide nama & branding",
    "Membuat Chicken Roll bonus.mp4": "Bonus: membuat chicken roll", "12 - Evaluasi Produk yang Bagus dan Pas untuk Dijual.mp4": "12. Evaluasi produk yang bagus dan pas untuk dijual",
    "Salinan 2.1.mp4": "Sesi 2 (lanjutan)", "SOP Proses Pembelian": "SOP proses pembelian",
}


def rapikan(t, slug):
    if t in GANTI: return GANTI[t]
    t = re.sub(r"\.(mp4|mp3|pdf|docx|jpe?g|zip|html)$", "", t, flags=re.I)
    t = re.sub(r"\s*-\s*Kursus Bisnis Jura?n?gan Pentol", "", t)
    t = re.sub(r"-WPS Office$", "", t)
    t = re.sub(r"-\d{8}T\d+Z-\d+$", "", t)
    t = re.sub(r"^(E-Course|e-Course)( Bahan Ajar| Bacaan)?\s*-?\s*", "", t)
    m = re.match(r"^(BONUS-)?(\d+)-?(\d+)?\s+FOOD DELIVERY (MASTERY|SERVICE)\s+(.*)$", t)
    if m:
        isi = huruf(m.group(5)).replace(" _", "%")
        t = f"Bonus {m.group(2)}: {isi}" if m.group(1) else f"{m.group(2)}.{m.group(3)} {isi}"
    t = re.sub(r"^Salinan\s+", "Sesi ", t)
    if slug == "ayam-geprek" and re.fullmatch(r"\d+", t): t = f"Desain promosi {t}"
    t = t.replace(" _ ", " & ").replace("_", " ")
    t = huruf(re.sub(r"\s+", " ", t).strip())
    return t[:1].upper() + t[1:]


def kunci(m):
    t = m["judul"].lower()
    if t.startswith(("opening", "1.1 intro")): return (-1, 0, t)
    if t.startswith("closing"): return (999, 0, t)
    if t.startswith("bonus"): return (500, 0, t)
    n = re.match(r"^(?:sesi |desain promosi )?(\d+)(?:[.-](\d+))?", t)
    if n: return (int(n.group(1)), int(n.group(2) or 0), t)
    return (0 if m["jenis"] in ("pdf", "dokumen") else 300, 0, t)


def main():
    fs = json.load(open(sys.argv[1]))
    anak = {}
    for f in fs: anak.setdefault(f["parentId"], []).append(f)
    byid = {f["id"]: f for f in fs}

    def materi(daftar, slug):
        out = []
        for f in daftar:
            if f["mimeType"] == FOLDER or f["title"] in LEWATI: continue
            out.append({"id": f["id"], "judul": rapikan(f["title"], slug), "jenis": jenis(f["mimeType"], f["title"]),
                        "mb": round(int(f.get("fileSize") or 0) / 1e6, 1)})
        return sorted(out, key=kunci)

    hasil = []
    for slug, judul, kel, ringkas, akar in KELAS:
        if akar.startswith("@"):
            bagian = [{"isi": materi([byid[akar[1:]]], slug)}]
        else:
            bagian = []
            def jalan(fid, nama):
                isi = materi(anak.get(fid, []), slug)
                if isi: bagian.append({"judul": nama, "isi": isi})
                for sub in sorted((x for x in anak.get(fid, []) if x["mimeType"] == FOLDER), key=lambda x: x["title"]):
                    jalan(sub["id"], JUDUL_BAGIAN.get(sub["title"], sub["title"]))
            jalan(akar, None)
            if len(bagian) > 1 and bagian[0]["judul"] is None: bagian[0]["judul"] = "Mulai di sini"
        bagian = [{k: v for k, v in b.items() if v is not None} for b in bagian]
        hasil.append({"slug": slug, "judul": judul, "kelompok": kel, "ringkas": ringkas, "bagian": bagian})

    print("// Dibuat otomatis oleh scripts/materi-dari-drive.py dari folder Google Drive \"Materi e-Course\".")
    print("// Jangan diubah manual: ubah skripnya lalu jalankan ulang.")
    print('import type { Kelas } from "./materi-tipe";')
    print('import { KELAS_GEPREK } from "./materi-geprek";\n')
    print("const DARI_DRIVE: Kelas[] = " + json.dumps(hasil, ensure_ascii=False, indent=1) + ";\n")
    print("export const KELAS: Kelas[] = [KELAS_GEPREK, ...DARI_DRIVE];")


main()
