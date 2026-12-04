// QRIS: membaca kode QRIS statis milik penjual lalu membuat QRIS dengan nominal otomatis (dinamis)
// sesuai total belanja, supaya pembeli tidak salah ketik nominal. Format mengikuti EMVCo MPM:
// tiap data = ID 2 digit + panjang 2 digit + isi; diakhiri tag 63 berisi CRC16-CCITT.

export type Tlv = { id: string; nilai: string };

export function parseTlv(s: string): Tlv[] | null {
  const hasil: Tlv[] = [];
  let i = 0;
  while (i < s.length) {
    const id = s.slice(i, i + 2);
    const pj = Number(s.slice(i + 2, i + 4));
    if (!/^\d{2}$/.test(id) || !/^\d{2}$/.test(s.slice(i + 2, i + 4)) || i + 4 + pj > s.length) return null;
    hasil.push({ id, nilai: s.slice(i + 4, i + 4 + pj) });
    i += 4 + pj;
  }
  return hasil;
}

const tlv = (id: string, nilai: string) => id + String(nilai.length).padStart(2, "0") + nilai;

/** CRC16-CCITT (poly 0x1021, awal 0xFFFF), 4 huruf heksadesimal kapital. */
export function crc16(s: string): string {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export type InfoQris = { valid: true; merchant: string; kota: string; dinamis: boolean } | { valid: false; alasan: string };

/** Periksa apakah teks hasil pindai adalah QRIS yang sah. */
export function cekQris(payload: string): InfoQris {
  const s = payload.trim();
  if (!s.startsWith("000201")) return { valid: false, alasan: "Bukan kode QRIS (format pembayaran tidak dikenali)." };
  const data = parseTlv(s);
  if (!data) return { valid: false, alasan: "Kode QR rusak atau terpotong." };
  const crc = data.at(-1);
  if (crc?.id !== "63" || crc.nilai.length !== 4) return { valid: false, alasan: "Kode QRIS tidak lengkap." };
  if (crc16(s.slice(0, -4)).toUpperCase() !== crc.nilai.toUpperCase()) return { valid: false, alasan: "Kode QRIS tidak sah (cek digit gagal)." };
  const isQris = data.some((d) => /^(2[6-9]|[3-4]\d|5[01])$/.test(d.id) && d.nilai.includes("ID.CO.QRIS"));
  if (!isQris) return { valid: false, alasan: "Ini kode QR pembayaran, tapi bukan QRIS Indonesia." };
  const ambil = (id: string) => data.find((d) => d.id === id)?.nilai ?? "";
  return { valid: true, merchant: ambil("59"), kota: ambil("60"), dinamis: ambil("01") === "12" };
}

/** Buat QRIS bernominal dari QRIS statis. Nominal dibulatkan ke rupiah. */
export function qrisDenganNominal(payload: string, nominal: number): string {
  const s = payload.trim();
  const data = parseTlv(s);
  if (!data) throw new Error("QRIS tidak valid");
  const jumlah = Math.round(nominal);
  if (!(jumlah > 0) || jumlah > 99_999_999) throw new Error("Nominal tidak valid");
  const tanpa = data.filter((d) => d.id !== "63" && d.id !== "54");
  const out: Tlv[] = [];
  let sudah = false;
  for (const d of tanpa) {
    if (!sudah && Number(d.id) > 54) {
      out.push({ id: "54", nilai: String(jumlah) });
      sudah = true;
    }
    out.push(d.id === "01" ? { id: "01", nilai: "12" } : d);
  }
  if (!sudah) out.push({ id: "54", nilai: String(jumlah) });
  const badan = out.map((d) => tlv(d.id, d.nilai)).join("") + "6304";
  return badan + crc16(badan);
}

/** Nomor pesanan pendek untuk dicocokkan dengan bukti bayar, mis. "WS-1204-7K3". */
export function nomorPesanan(t = new Date(), acak = Math.random()) {
  const kode = Math.floor(acak * 36 ** 3).toString(36).toUpperCase().padStart(3, "0");
  return `WS-${String(t.getDate()).padStart(2, "0")}${String(t.getMonth() + 1).padStart(2, "0")}-${kode}`;
}
