import { generateText, streamText, Output } from "ai";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { RESEP_MAP } from "@/data/resep";

export const maxDuration = 60;

const MODEL = process.env.AI_MODEL || "anthropic/claude-haiku-5.5";

const DASAR = `Kamu adalah asisten WarungSkill, aplikasi untuk pemula usaha kuliner rumahan di Indonesia.
Jawab dalam bahasa Indonesia yang santai, hangat, dan mudah dipahami (seperti teman yang paham bisnis makanan).
Berikan saran yang praktis dan realistis untuk modal kecil. Jangan menjanjikan penghasilan tertentu.
Gunakan Rupiah untuk harga. Jawab ringkas, pakai poin bila perlu.`;

type Pesan = { role: "user" | "assistant"; content: string };

// Batas sederhana per pengguna per instance (anti-spam)
const jejak = new Map<string, number[]>();
function bolehLanjut(id: string) {
  const now = Date.now();
  const arr = (jejak.get(id) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  if (arr.length >= 60) return false;
  arr.push(now);
  jejak.set(id, arr);
  return true;
}

export async function POST(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return Response.json({ error: "Masuk dulu untuk memakai fitur AI." }, { status: 401 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const { data: u } = await sb.auth.getUser(token);
  if (!u.user) return Response.json({ error: "Sesi habis, silakan masuk lagi." }, { status: 401 });
  if (!bolehLanjut(u.user.id)) return Response.json({ error: "Batas pemakaian AI per jam tercapai. Coba lagi nanti ya." }, { status: 429 });

  const body = await req.json();
  const mode = body.mode as string;

  try {
    if (mode === "nama") {
      const { jualan, kesan, kata, kota } = body;
      const r = await generateText({
        model: MODEL,
        system: DASAR,
        maxOutputTokens: 1500,
        output: Output.object({
          schema: z.object({
            ide: z.array(z.object({ nama: z.string(), tagline: z.string(), alasan: z.string() })).min(4).max(8),
          }),
        }),
        prompt: `Buatkan 6 ide nama usaha kuliner yang mudah diingat, mudah diucapkan, dan cocok untuk Instagram/WhatsApp.
Jualan: ${jualan}
Kesan yang diinginkan: ${kesan || "bebas"}
Kata yang wajib ada (opsional): ${kata || "-"}
Kota/area: ${kota || "-"}
Untuk tiap ide beri tagline pendek (maks 8 kata) dan alasan singkat 1 kalimat. Hindari nama merek terkenal yang sudah ada.`,
      });
      return Response.json(r.output);
    }

    if (mode === "konten") {
      const { menu, harga, platform, tujuan, gaya } = body;
      const r = await generateText({
        model: MODEL,
        system: DASAR,
        maxOutputTokens: 2500,
        output: Output.object({
          schema: z.object({
            caption: z.array(z.string()).min(3).max(3),
            hook: z.array(z.object({ hook: z.string(), alur: z.string() })).min(3).max(3),
            hashtag: z.array(z.string()).max(15),
          }),
        }),
        prompt: `Buat konten jualan untuk ${platform || "Instagram & WhatsApp"}.
Menu: ${menu}
Harga: ${harga || "-"}
Tujuan: ${tujuan || "menarik pesanan pre-order"}
Gaya bahasa: ${gaya || "santai dan menggugah selera"}
Berikan: 3 caption siap posting (dengan emoji secukupnya dan ajakan pesan via WhatsApp), 3 ide video pendek (hook 3 detik pertama + alur singkat scene demi scene), dan maksimal 15 hashtag relevan. Jangan memakai klaim penghasilan.`,
      });
      return Response.json(r.output);
    }

    if (mode === "desain") {
      const { menu, harga, promo } = body;
      const r = await generateText({
        model: MODEL,
        system: DASAR,
        maxOutputTokens: 600,
        output: Output.object({
          schema: z.object({ judul: z.string(), subjudul: z.string(), ajakan: z.string(), badge: z.string() }),
        }),
        prompt: `Tulis teks pendek untuk desain promosi makanan.
Menu: ${menu}. Harga: ${harga || "-"}. Info promo: ${promo || "-"}.
judul: maks 4 kata, menggoda. subjudul: maks 10 kata. ajakan: maks 5 kata (mis. "Pesan sekarang via WA"). badge: maks 3 kata (mis. "Fresh tiap hari").`,
      });
      return Response.json(r.output);
    }

    if (mode === "tanya-resep" || mode === "mentor") {
      const pesan = (body.pesan as Pesan[]).slice(-12);
      let system = DASAR;
      if (mode === "tanya-resep") {
        const r = body.resep ? RESEP_MAP[String(body.resep)] : undefined;
        system += `\nKamu ahli resep jajanan dan masakan rumahan. Bantu soal substitusi bahan, menekan modal, mengubah porsi, memperbaiki hasil masakan yang gagal, dan daya tahan makanan.`;
        if (r) {
          system += `\nResep yang sedang dibahas: ${r.nama} (hasil ${r.hasil} ${r.satuan}, jual ${r.hargaJual}/${r.satuan}).
Bahan: ${r.bahan.map(([k, q]) => `${k} ${q}`).join(", ")}.
Langkah: ${r.langkah.map((l, i) => `${i + 1}. ${l.t}`).join(" ")}`;
        }
      } else {
        system += `\nKamu mentor bisnis kuliner rumahan. Bantu soal memilih menu, menentukan harga, strategi promosi di WhatsApp/Instagram/TikTok, sistem pre-order, titip jual, bazar, pelayanan pelanggan, dan mengatur keuangan usaha kecil. Ajukan pertanyaan balik bila informasinya kurang.`;
        if (body.konteks) system += `\nInfo usaha pengguna: ${body.konteks}`;
      }
      const s = streamText({ model: MODEL, system, messages: pesan, maxOutputTokens: 1500 });
      return s.toTextStreamResponse();
    }

    return Response.json({ error: "Mode tidak dikenal" }, { status: 400 });
  } catch (e) {
    console.error("AI error", e);
    return Response.json({ error: "AI sedang tidak tersedia. Coba lagi sebentar lagi." }, { status: 500 });
  }
}
