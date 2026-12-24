import { namaPanggil, sapaan } from "@/lib/nama";

// Nomor WhatsApp: ubah format apa pun (0812..., +62 812-..., 62812...) ke format wa.me (62812...).

export function nomorWa(no: string | null | undefined): string {
  let d = String(no ?? "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2); // 0062812…
  if (d.startsWith("620")) d = "62" + d.slice(3); // "+62 0812…": nol di belakang kode negara
  else if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return d.length >= 9 && d.length <= 15 ? d : "";
}

/** Cari lewat nomor: "0812", "62812", dan "812" semuanya menemukan orang yang sama. */
export function cocokNomor(q: string, no: string | null | undefined) {
  if (/[^\d\s+()-]/.test(q)) return false;
  const inti = (s: string) => s.replace(/\D/g, "").replace(/^(00)?620?|^0/, "");
  const k = inti(q);
  return k.length >= 3 && inti(String(no ?? "")).includes(k);
}

/** Tautan wa.me. Tanpa nomor yang sah, WhatsApp akan meminta pilih kontak sendiri. */
export function linkWa(no: string | null | undefined, teks: string) {
  const n = nomorWa(no);
  return `https://wa.me/${n}?text=${encodeURIComponent(teks)}`;
}

/** Ganti {nama} di templat pesan dengan nama depan pelanggan. "Kak {nama}" untuk Bu Rina jadi "Bu Rina", bukan "Kak Bu". */
export function isiTemplat(t: string, nama: string) {
  return t.replace(/\bKak \{nama\}/gi, () => sapaan(nama)).replace(/\{nama\}/gi, () => namaPanggil(nama));
}
