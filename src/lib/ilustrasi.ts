// Ilustrasi pengganti foto: resep tanpa foto memakai gambar jenis masakannya (public/ilustrasi/*.svg,
// dibuat oleh scripts/ilustrasi.mjs). Dipilih dari nama resep, lalu dari kategorinya bila tidak dikenali.
import type { Kategori, ResepKartu } from "@/data/kategori";

/** Urutan penting: aturan yang lebih khusus ditulis lebih dulu. */
const ATURAN: [RegExp, string][] = [
  // Hanya di awal nama: "Ayam Geprek Sambal Bawang" tetap ayam
  [/^(aneka )?(sambal|sambel|bumbu rujak)\b/, "sambal"],
  [/^(saus|selai|kecap|mayones|dressing|chutney|hutney|bumbu dasar)\b/, "saus"],
  [/\b(martabak|terang bulan)\b/, "martabak"],
  [/\blapis (legit|surabaya)\b|\blapis\b|\blegit\b/, "lapis"],
  [/\bpisang goreng|goreng pisang|churros|turon\b/, "gorengan"],
  [/\b(donat|bomboloni|donut)\b/, "donat"],
  [/\b(cookies?|kue kering|nastar|kastengel|kaasstengels?|putri salju|sagu|thumbprint|lidah kucing|semprit|biskuit)\b/, "cookies"],
  [/\b(brownies|cake|bolu|tiramisu|cheesecake|(cup)?cakes?|muffin|napoleon|kue cubit|kue pukis|kue pisang|sponge|black forest|red velvet)\b/, "cake"],
  [/\b(klepon|onde|mochi|ketan|getuk|lupis|cenil|kue ku|putu|dadar gulung|nagasari|lemper|ongol|wajik|jenang|dodol|ronde)\b/, "tradisional"],
  [/\b(cokelat|cornflakes|kacang|choco\w*)\b/, "cookies"],
  [/\b(burger|sandwich|banh mi|hot ?dog|kebab|roti isi)\b/, "rotiisi"],
  [/\b(puding|pudding|jelly|agar|silky|panna ?cotta|custard)\b/, "puding"],
  [/\b(es krim|ice cream|gelato|sundae|es teler|es campur|es buah|es doger|es cincau|es pisang ijo|sop buah|bingsu|dingsu|halo)\b/, "eskrim"],
  [/\b(matcha|ube|taro|red velvet) latte\b|\bcokelat susu\b/, "boba"],
  [/\b(kopi|coffee|latte|ca phe|cappuccino|mocha|dirty)\b/, "kopi"],
  [/\b(boba|cendol|dawet|matcha|cokelat|milk ?tea|thai tea|susu)\b/, "boba"],
  [/\b(strawberry|stroberi|berry|semangka|naga|soda|sunrise|leci|bit)\b/, "jusmerah"],
  [/\b(teh|tea|es jeruk|kunyit|jahe|lemon)\b/, "esteh"],
  [/\b(jus|juice|smoothie|es)\b/, "jus"],
  [/\b(nasi|rice|bubur|risotto|kebuli|lontong|ketupat)\b/, "nasi"],
  [/\b(mie?|bakmi|kwetiau|spag(h)?et(t)?i|pasta|ramen|udon|bihun|soun|pad thai|pho|laksa|seblak)\b/, "mie"],
  [/\b(dimsum|siomay|shumai|hakau|gyoza|pangsit|wonton|dumpling)\b/, "dimsum"],
  [/\b(sate|satay|yakitori)\b/, "sate"],
  [/\b(soto|sup|sop|bakso|kuah|kari|gulai|rawon|tom yum|opor|pindang|tekwan|model|lakso|celimpungan|burgo|kaldu|laksa|tongseng|pempek|cuko)\b/, "kuah"],
  [/\b(cilok|pentol|takoyaki|bola|kwek|bitterballen|perkedel|cimol|tahu bulat)\b/, "bola"],
  [/\b(kerupuk|keripik|kripik|rempeyek|peyek|makaroni|basreng|rengginang|chips)\b/, "kerupuk"],
  [/\b(ayam|chicken|bebek|katsu|burung)\b/, "ayam"],
  [/\b(ikan|udang|cumi|seafood|lele|nila|gurame|tuna|kepiting|bandeng|teri)\b/, "ikan"],
  [/\b(acar|asinan|salad|rujak|rojak|kimchi|gado|pecel|karedok|urap)\b/, "salad"],
  [/\b(roti|bread|bun|bakpao|bapao|croffle|toast|croissant|pizza)\b/, "roti"],
];

/** Hanya gambar yang wajar untuk kategorinya, supaya "Es Krim Kopi" tidak jadi gelas kopi dan "Roti Ayam" tidak jadi ayam. */
const KHUSUS: Partial<Record<Kategori, string[]>> = {
  minuman: ["kopi", "boba", "jusmerah", "esteh", "jus", "eskrim"],
  roti: ["donat", "rotiisi", "roti"],
  dessert: ["cake", "tradisional", "puding", "eskrim"],
  "rujak-salad": ["salad"],
  "kue-manis": ["martabak", "lapis", "donat", "cookies", "cake", "tradisional", "gorengan"],
  frozen: ["frozen"],
};
const BAWAAN: Record<Kategori, string> = {
  "makanan-berat": "tumis",
  "jajanan-gurih": "gorengan",
  "kue-manis": "tradisional",
  roti: "roti",
  dessert: "puding",
  "rujak-salad": "salad",
  minuman: "jus",
  frozen: "frozen",
};
/** Minuman & kue tidak pernah dipakai untuk masakan, walau namanya mengandung "es"/"cokelat"/"lemon". */
const BUKAN_MASAKAN = new Set(["kopi", "boba", "jusmerah", "esteh", "jus", "eskrim", "cookies", "cake", "lapis"]);

export function ilustrasiResep(r: Pick<ResepKartu, "nama" | "kategori">): string {
  const nama = r.nama.toLowerCase();
  const boleh = KHUSUS[r.kategori];
  const cocok = ATURAN.find(([re, g]) => (boleh ? boleh.includes(g) : !BUKAN_MASAKAN.has(g)) && re.test(nama));
  return cocok?.[1] ?? BAWAAN[r.kategori];
}

/** Warna alas yang membuat gambarnya menonjol */
export const ALAS: Record<string, string> = {
  salad: "bg-kertas", sambal: "bg-kunyit-100", saus: "bg-kunyit-100", mie: "bg-kunyit-100", kuah: "bg-kertas", nasi: "bg-untung-50",
  ayam: "bg-kunyit-100", ikan: "bg-untung-50", sate: "bg-kertas", tumis: "bg-kunyit-100", kopi: "bg-kunyit-100", boba: "bg-brand-100",
  jus: "bg-untung-50", jusmerah: "bg-kunyit-100", esteh: "bg-untung-50", frozen: "bg-kertas", cake: "bg-bahaya-50", puding: "bg-bahaya-50",
  eskrim: "bg-kunyit-100", donat: "bg-untung-50", tradisional: "bg-kunyit-100", lapis: "bg-kertas", gorengan: "bg-untung-50", dimsum: "bg-bahaya-50",
  roti: "bg-kunyit-100", rotiisi: "bg-bahaya-50", martabak: "bg-untung-50", cookies: "bg-kunyit-100", bola: "bg-kunyit-100", kerupuk: "bg-untung-50",
};
