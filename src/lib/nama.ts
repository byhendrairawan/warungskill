// Nama orang & menu diketik bebas oleh pemilik usaha ("Bu Rina", "🍢 Sate Taichan", "Hj. Sri"),
// jadi mengambil huruf atau kata pertama begitu saja sering salah.

/** Huruf/angka pertama untuk inisial. Emoji & tanda baca di depan dilewati; "?" bila tidak ada huruf sama sekali. */
export const hurufDepan = (nama: string | null | undefined) => ((nama ?? "").normalize("NFC").match(/[\p{L}\p{N}]/u)?.[0] ?? "?").toUpperCase();

const PANGGILAN = new Set(["bu", "ibu", "pak", "bapak", "mbak", "mba", "mas", "kak", "kakak", "bang", "abang", "teh", "teteh", "aa", "kang", "om", "tante", "bude", "pakde", "budhe", "pakdhe", "cik", "ci", "koh", "ko", "uni", "uda", "neng", "ustadz", "ustad", "ustadzah"]);
const GELAR = new Set(["h", "hj", "dr", "drg", "ir", "prof", "kh", "drs", "dra"]);
const polos = (kata: string) => kata.toLowerCase().replace(/\./g, "");

/** Dipakai untuk {nama} yang berdiri sendiri: "Siti Aminah" jadi "Siti", "Bu Rina" jadi "Bu Rina". */
export const namaPanggil = (nama: string) => {
  const s = sapaan(nama);
  return s.startsWith("Kak ") && !/^kak\b/i.test(nama.trim()) ? s.slice(4) : s;
};

/** Sapaan di pesan WA: "Rina Wati" jadi "Kak Rina", "Bu Rina" tetap "Bu Rina" (bukan "Kak Bu"). */
export function sapaan(nama: string) {
  const kata = nama.trim().split(/\s+/).filter((k) => /\p{L}/u.test(k));
  const depan = kata.length > 1 && PANGGILAN.has(polos(kata[0])) ? kata.shift()! : "Kak";
  const inti = kata.find((k) => !GELAR.has(polos(k))) ?? kata[0];
  return inti ? `${depan} ${inti.replace(/,$/, "")}` : "Kak";
}
