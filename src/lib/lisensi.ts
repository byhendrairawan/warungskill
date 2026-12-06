// Lisensi WarungSkill: hanya pembeli (email yang terdaftar di tabel lisensi) yang bisa memakai app.
// Fungsi di file ini murni (tanpa Supabase) supaya bisa diuji.

export type StatusLisensi = "aktif" | "tamu" | "belum_beli" | "dicabut" | "perangkat_penuh" | "perangkat_baru" | "belum_disiapkan";

export type PerangkatAktif = { id: string; nama: string; terakhir_aktif: string };

export type HasilLisensi = {
  status: StatusLisensi;
  admin?: boolean;
  email?: string;
  maks?: number;
  perangkat?: PerangkatAktif[];
};

/** Link halaman jualan (LP). Kosong = tombol beli diarahkan ke WhatsApp admin. */
export const LINK_BELI = process.env.NEXT_PUBLIC_LINK_BELI || "";
/** Nomor WA admin untuk bantuan akses, format 62xxxx. */
export const WA_ADMIN = (process.env.NEXT_PUBLIC_WA_ADMIN || "").replace(/\D/g, "");

export const LS_PERANGKAT = "ws_perangkat";
export const LS_LISENSI = "ws_lisensi";
/** Berapa lama status "aktif" terakhir dipercaya saat offline (kasir tetap jalan tanpa sinyal) */
export const MASA_OFFLINE_MS = 14 * 24 * 3600 * 1000;

export function normalEmail(v: unknown): string | null {
  const e = String(v ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 254 ? e : null;
}

/** Nomor WA ke format 62xxxxxxxx, atau null bila tidak masuk akal */
export function normalWa(v: unknown): string | null {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  return /^62\d{8,13}$/.test(d) ? d : null;
}

/** Nama perangkat yang mudah dikenali di daftar "perangkat aktif" */
export function namaPerangkat(ua: string): string {
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? (/Mobile/.test(ua) ? "HP Android" : "Tablet Android")
    : /Windows/.test(ua) ? "Windows" : /Mac OS X|Macintosh/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "Chromebook" : /Linux/.test(ua) ? "Linux" : "Perangkat";
  const br = /Edg\//.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox\//.test(ua) ? "Firefox"
    : /CriOS|Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "";
  return br ? `${os} · ${br}` : os;
}

/** Status yang tersimpan di perangkat masih boleh dipakai saat offline? */
export function cacheMasihBerlaku(c: { status?: string; waktu?: number } | null, sekarang = Date.now()): boolean {
  return !!c && c.status === "aktif" && typeof c.waktu === "number" && sekarang - c.waktu < MASA_OFFLINE_MS && c.waktu <= sekarang + 60_000;
}

// ---------- Webhook pembayaran (platform belum dipilih: baca berbagai format umum) ----------

const KUNCI_EMAIL = ["email", "customer_email", "buyer_email", "email_address", "payer_email"];
const KUNCI_NAMA = ["name", "nama", "customer_name", "buyer_name", "full_name", "fullname", "first_name"];
const KUNCI_WA = ["phone", "whatsapp", "wa", "phone_number", "customer_phone", "mobile", "no_hp", "handphone"];
const KUNCI_ORDER = ["order_id", "orderid", "invoice_id", "invoice", "transaction_id", "external_id", "reference", "order_number", "id"];
const KUNCI_STATUS = ["status", "payment_status", "transaction_status", "order_status", "state", "event"];
const LUNAS = new Set(["paid", "settlement", "capture", "success", "succeeded", "completed", "complete", "lunas", "berhasil", "payment.success", "order.paid", "invoice.paid", "payment_success"]);

type Obj = Record<string, unknown>;

/** Cari nilai pertama untuk salah satu kunci, menelusuri objek bersarang (maks 4 tingkat). */
function cari(o: unknown, kunci: string[], dalam = 0): string | null {
  if (!o || typeof o !== "object" || dalam > 4) return null;
  const obj = o as Obj;
  for (const k of kunci) {
    const hit = Object.keys(obj).find((x) => x.toLowerCase() === k);
    const v = hit !== undefined ? obj[hit] : undefined;
    if ((typeof v === "string" && v.trim()) || typeof v === "number") return String(v).trim();
  }
  for (const v of Object.values(obj)) {
    const r = cari(v, kunci, dalam + 1);
    if (r) return r;
  }
  return null;
}

export type DataPembelian = { email: string | null; nama: string | null; wa: string | null; orderId: string | null; lunas: boolean; status: string | null };

export function bacaPembelian(body: unknown): DataPembelian {
  const status = cari(body, KUNCI_STATUS);
  const statusLain = cari(body, ["payment_status", "transaction_status"]);
  const lunas = [status, statusLain].some((s) => !!s && LUNAS.has(s.toLowerCase()));
  return {
    email: normalEmail(cari(body, KUNCI_EMAIL)),
    nama: cari(body, KUNCI_NAMA)?.slice(0, 120) ?? null,
    wa: normalWa(cari(body, KUNCI_WA)),
    orderId: cari(body, KUNCI_ORDER)?.slice(0, 120) ?? null,
    lunas,
    status: status?.slice(0, 60) ?? null,
  };
}

/** Pesan WA berisi link aktivasi untuk pembeli */
export function pesanAktivasi(nama: string | null, link: string): string {
  return `Halo${nama ? " " + nama.split(" ")[0] : ""}, terima kasih sudah membeli WarungSkill!

Klik link ini untuk membuat kata sandi dan mulai memakai app (link berlaku 24 jam):
${link}

Setelah itu, masuk dengan email dan kata sandi yang kamu buat. Simpan pesan ini ya.`;
}
