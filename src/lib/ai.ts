import { supabase } from "@/lib/supabase";

async function header() {
  const { data } = await supabase().auth.getSession();
  const t = data.session?.access_token;
  if (!t) throw new Error("Masuk dulu untuk memakai fitur AI.");
  return { "Content-Type": "application/json", Authorization: `Bearer ${t}` };
}

export async function tanyaAI<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/ai", { method: "POST", headers: await header(), body: JSON.stringify(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || "Terjadi kesalahan.");
  return j as T;
}

export async function obrolanAI(body: Record<string, unknown>, onTeks: (t: string) => void) {
  const res = await fetch("/api/ai", { method: "POST", headers: await header(), body: JSON.stringify(body) });
  if (!res.ok || !res.body) {
    const j = await res.json().catch(() => ({}));
    throw new Error(j.error || "Terjadi kesalahan.");
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let teks = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    teks += dec.decode(value, { stream: true });
    onTeks(teks);
  }
  return teks;
}
