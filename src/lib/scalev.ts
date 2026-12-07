// Integrasi Scalev (checkout & pembayaran). Docs: https://docs.scalev.dev/docs/sell-one-time-software-with-scalev
// Fungsi murni supaya bisa diuji; dipakai oleh /api/pembayaran.
import { createHmac, timingSafeEqual } from "node:crypto";
import { normalEmail, normalWa } from "@/lib/lisensi";

/** Cek tanda tangan X-Scalev-Hmac-Sha256 (Base64 HMAC-SHA256 atas body mentah). */
export function tandaTanganScalevSah(bodyMentah: string, tanda: string | null, rahasia: string | undefined): boolean {
  if (!rahasia || !tanda) return false;
  const harap = createHmac("sha256", rahasia).update(bodyMentah, "utf8").digest();
  let terima: Buffer;
  try {
    terima = Buffer.from(tanda, "base64");
  } catch {
    return false;
  }
  return terima.length === harap.length && timingSafeEqual(terima, harap);
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const teks = (v: unknown, max = 200) => (typeof v === "string" || typeof v === "number" ? String(v).trim().slice(0, max) : null) || null;

export type EventScalev = {
  event: string;
  eventId: string | null;
  waktu: string | null;
  /** id internal pesanan Scalev (data.id), kunci penghubung order.created ↔ payment.received */
  pesananId: string | null;
  /** nomor order yang dilihat pembeli (data.order_id) */
  nomorOrder: string | null;
  email: string | null;
  nama: string | null;
  wa: string | null;
  statusBayar: string | null;
  varian: string[];
};

export function bacaEventScalev(body: unknown): EventScalev {
  const b = obj(body);
  const d = obj(b.data);
  const cust = obj(d.customer);
  const tujuan = obj(d.destination_address);
  const varian = Array.isArray(d.orderlines)
    ? (d.orderlines as unknown[]).map((l) => teks(obj(l).variant_unique_id, 80)).filter((x): x is string => !!x)
    : [];
  return {
    event: teks(b.event, 60) ?? "",
    eventId: teks(b.unique_id, 120),
    waktu: teks(b.timestamp, 40),
    pesananId: teks(d.id, 80),
    nomorOrder: teks(d.order_id, 80),
    email: normalEmail(cust.email) ?? normalEmail(tujuan.email),
    nama: teks(cust.name, 120) ?? teks(tujuan.name, 120),
    wa: normalWa(cust.phone) ?? normalWa(tujuan.phone),
    statusBayar: teks(d.payment_status, 30),
    varian,
  };
}

export const sudahDibayar = (s: string | null) => s === "paid" || s === "settled";

/** Daftar variant_unique_id produk app WarungSkill (env SCALEV_VARIANT_IDS, dipisah koma). */
export function varianApp(env = process.env.SCALEV_VARIANT_IDS): Set<string> {
  return new Set((env ?? "").split(",").map((s) => s.trim()).filter(Boolean));
}
