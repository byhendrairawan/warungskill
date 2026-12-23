// Aktivasi langsung setelah bayar, tanpa menunggu email.
//
// 1. Landing page membuat kode acak di browser pembeli dan menitipkannya di alamat balik:
//    /pembayaran/berhasil#k=<kode>. Bagian setelah # tidak pernah dikirim ke server atau tercatat di log.
// 2. Setelah pesanan dibuat, landing page mendaftarkan SIDIK (SHA-256) kode itu bersama secret_slug pesanan.
// 3. Webhook pembayaran yang bertanda tangan membuat lisensi seperti biasa.
// 4. Halaman "pembayaran diterima" menukar kode dengan link buat kata sandi, hanya bila pesanannya
//    sudah lunas dan akunnya belum pernah dipakai masuk.
//
// Pembeli yang kehilangan halaman itu memakai /akses: kode yang tersimpan di browser yang sama, atau
// link pesanannya di Scalev (memuat secret_slug yang acak). Email saja tidak pernah cukup untuk melihat link.
import { createHash } from "node:crypto";

export const EVENT_DAFTAR = "aktivasi.daftar";
/** Kode dan link pesanan hanya berlaku 7 hari sejak pesanan dibuat */
export const MASA_KODE_MS = 7 * 24 * 3600 * 1000;

const teks = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Kode acak dari browser (32 byte base64url) */
export const bacaKode = (v: unknown): string | null => (/^[A-Za-z0-9_-]{40,64}$/.test(teks(v)) ? teks(v) : null);
export const bacaSidik = (v: unknown): string | null => (/^[a-f0-9]{64}$/.test(teks(v)) ? teks(v) : null);
export const bacaSlugPesanan = (v: unknown): string | null => (/^[A-Za-z0-9_-]{16,120}$/.test(teks(v)) ? teks(v) : null);
/** Link pesanan yang ditempel pembeli (https://…/o/<slug>, boleh berada di dalam teks chat), atau slug-nya saja */
export const bacaLinkPesanan = (v: unknown): string | null => {
  const t = teks(v).slice(0, 2000);
  return t.match(/\/o\/([A-Za-z0-9_-]{16,120})(?![A-Za-z0-9_-])/)?.[1] ?? bacaSlugPesanan(t);
};

export const sidikKode = (kode: string) => createHash("sha256").update(kode, "utf8").digest("hex");
export const idEventSidik = (sidik: string) => `aktivasi:${sidik}`;
export const kodeMasihBerlaku = (dibuat: string, sekarang = Date.now()) => sekarang - Date.parse(dibuat) < MASA_KODE_MS;

export type StatusAktivasi = "menunggu" | "siap" | "sudah" | "tidak_dikenal";
