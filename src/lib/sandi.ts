// Aturan kata sandi sederhana yang dimengerti orang awam.
const UMUM = new Set(["12345678", "123456789", "1234567890", "password", "password1", "qwerty123", "11111111", "00000000", "87654321", "iloveyou", "warungskill", "bismillah"]);

export function kekuatanSandi(s: string): { galat: string | null } {
  if (s.length < 8) return { galat: "Minimal 8 karakter." };
  if (s.length > 72) return { galat: "Maksimal 72 karakter." };
  if (UMUM.has(s.toLowerCase())) return { galat: "Kata sandi ini terlalu mudah ditebak." };
  if (!/[a-zA-Z]/.test(s) || !/\d/.test(s)) return { galat: "Campur huruf dan angka." };
  if (/^(.)\1+$/.test(s)) return { galat: "Jangan satu karakter diulang-ulang." };
  return { galat: null };
}
