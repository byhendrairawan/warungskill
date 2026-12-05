// Bentuk laporan error dari browser ke server (/api/galat). Murni (tanpa efek samping) supaya
// bisa diuji dan dipakai di klien maupun server.

export const BATAS = { pesan: 500, tumpukan: 2000, sumber: 60, url: 300, kode: 12, digest: 40, ua: 200 } as const;

export type LaporanGalat = {
  kode: string; // kode pendek yang juga ditampilkan ke pengguna, untuk mencari baris log-nya
  pesan: string;
  sumber: string; // bagian app yang melapor, mis. "halaman", "muat-hpp", "global"
  url: string; // hanya path, tanpa query (query bisa berisi data pribadi)
  tumpukan?: string;
  digest?: string; // id error server dari Next.js
};

/** Kode 6 huruf/angka yang mudah dibacakan (tanpa 0/O/1/I agar tidak tertukar). */
export function buatKode(acak: () => number = Math.random): string {
  const huruf = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += huruf[Math.floor(acak() * huruf.length)];
  return s;
}

const potong = (v: unknown, max: number) => (typeof v === "string" ? v : "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").slice(0, max);

/** Sembunyikan hal yang mirip data rahasia/pribadi sebelum ditulis ke log. */
export function samarkan(s: string): string {
  return s
    .replace(/eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]+/g, "[token]") // JWT
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .replace(/(\+?62|0)8\d{7,12}/g, "[nomor]")
    .replace(/(apikey|token|key|password|sandi)=[^&\s]+/gi, "$1=[disamarkan]");
}

/** Bersihkan & validasi laporan dari luar. Mengembalikan null bila bukan laporan yang sah. */
export function bersihkanLaporan(masuk: unknown): LaporanGalat | null {
  if (!masuk || typeof masuk !== "object") return null;
  const o = masuk as Record<string, unknown>;
  const kode = potong(o.kode, BATAS.kode);
  const pesan = samarkan(potong(o.pesan, BATAS.pesan)).trim();
  if (!/^[A-Z0-9]{4,12}$/.test(kode) || !pesan) return null;
  let url = potong(o.url, BATAS.url);
  url = url.startsWith("/") ? url.split(/[?#]/)[0] : "";
  const tumpukan = samarkan(potong(o.tumpukan, BATAS.tumpukan)) || undefined;
  const digest = potong(o.digest, BATAS.digest).replace(/[^\w-]/g, "") || undefined;
  return { kode, pesan, sumber: potong(o.sumber, BATAS.sumber).replace(/[^\w:-]/g, "") || "tak-dikenal", url, tumpukan, digest };
}

/** Error yang tidak perlu dilaporkan: gangguan jaringan pengguna, ekstensi browser, dan peringatan ResizeObserver. */
export function galatBising(pesan: string, tumpukan = ""): boolean {
  return (
    /failed to fetch|networkerror|load failed|network request failed|the internet connection appears to be offline|aborterror|the operation was aborted/i.test(pesan) ||
    /resizeobserver loop/i.test(pesan) ||
    /chrome-extension:|moz-extension:|safari-extension:/i.test(tumpukan)
  );
}
