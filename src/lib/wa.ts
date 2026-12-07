// Nomor WhatsApp: ubah format apa pun (0812..., +62 812-..., 62812...) ke format wa.me (62812...).

export function nomorWa(no: string | null | undefined): string {
  let d = String(no ?? "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d.length >= 9 && d.length <= 15 ? d : "";
}

/** Tautan wa.me. Tanpa nomor yang sah, WhatsApp akan meminta pilih kontak sendiri. */
export function linkWa(no: string | null | undefined, teks: string) {
  const n = nomorWa(no);
  return `https://wa.me/${n}?text=${encodeURIComponent(teks)}`;
}

/** Ganti {nama} di templat pesan dengan nama depan pelanggan */
export function isiTemplat(t: string, nama: string) {
  const depan = nama.trim().split(/\s+/)[0] || "Kak";
  return t.replace(/\{nama\}/gi, depan);
}
