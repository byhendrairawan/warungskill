// Data halaman yang diingat selama app terbuka. Saat pengguna kembali ke halaman yang sama, data terakhir
// langsung tampil (tanpa kerangka memuat) sambil versi terbaru diambil dari server.
// Kunci selalu memuat id akun, dan semuanya dilupakan saat keluar.
const isi = new Map<string, unknown>();

export const ingat = <T>(uid: string | undefined, nama: string): T | null => (uid ? ((isi.get(`${uid}:${nama}`) as T | undefined) ?? null) : null);
export const simpanIngatan = (uid: string | undefined, nama: string, v: unknown) => {
  if (uid) isi.set(`${uid}:${nama}`, v);
};
export const lupakanSemua = () => isi.clear();
