import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { timingSafeEqual } from "node:crypto";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/** Klien server dengan kunci service role (melewati RLS). Null bila kunci belum dipasang di Vercel. */
export function klienServis(): SupabaseClient | null {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!k) return null;
  return createClient(URL, k, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Klien anon tanpa sesi dengan alur "implicit": link email bisa dibuka di HP/browser mana pun. */
export function klienPublik(): SupabaseClient {
  return createClient(URL, ANON, { auth: { persistSession: false, autoRefreshToken: false, flowType: "implicit" } });
}

/** Pemanggil adalah admin app? Mengembalikan user id atau null. */
export async function cekAdmin(req: Request): Promise<string | null> {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return null;
  const sb = createClient(URL, ANON, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: u } = await sb.auth.getUser(token);
  if (!u.user) return null;
  const { data } = await sb.from("admin_app").select("user_id").eq("user_id", u.user.id).maybeSingle();
  return data ? u.user.id : null;
}

export function samaAman(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Alamat app untuk link di email/WA (pakai domain produksi, bukan domain pratinjau) */
export function asalApp(req: Request): string {
  return process.env.NEXT_PUBLIC_URL_APP || new globalThis.URL(req.url).origin;
}

/**
 * Buat link "buat kata sandi" untuk email ini tanpa mengirim email (dikirim lewat WA oleh admin).
 * Akun baru → link undangan; akun lama → link atur ulang sandi.
 */
export async function buatLinkAkses(sv: SupabaseClient, email: string, asal: string): Promise<string> {
  const redirectTo = `${asal}/masuk/sandi`;
  const undang = await sv.auth.admin.generateLink({ type: "invite", email, options: { redirectTo } });
  if (!undang.error && undang.data.properties?.action_link) return undang.data.properties.action_link;
  const ulang = await sv.auth.admin.generateLink({ type: "recovery", email, options: { redirectTo } });
  if (ulang.error || !ulang.data.properties?.action_link) throw ulang.error ?? new Error("Link gagal dibuat");
  return ulang.data.properties.action_link;
}

/**
 * Link "buat kata sandi" untuk pembeli yang baru bayar. Null bila akunnya sudah pernah dipakai masuk,
 * supaya kode aktivasi tidak pernah bisa mengambil alih akun yang sudah berjalan.
 */
export async function buatLinkAktivasiBaru(sv: SupabaseClient, email: string, asal: string): Promise<string | null> {
  const redirectTo = `${asal}/masuk/sandi`;
  const undang = await sv.auth.admin.generateLink({ type: "invite", email, options: { redirectTo } });
  if (!undang.error && undang.data.properties?.action_link) return undang.data.properties.action_link;
  const ulang = await sv.auth.admin.generateLink({ type: "recovery", email, options: { redirectTo } });
  if (ulang.error || !ulang.data.properties?.action_link) throw ulang.error ?? new Error("Link gagal dibuat");
  return ulang.data.user?.last_sign_in_at ? null : ulang.data.properties.action_link;
}
