# WarungSkill

Web app untuk pemula usaha kuliner rumahan: resep siap jual, kalkulator HPP, rencana belanja, catat jualan, toko online ke WhatsApp, desain promosi, dan asisten AI.

## Teknologi
- Next.js 15 (App Router) + Tailwind CSS 4
- Supabase (auth, Postgres dengan RLS, storage `foto-menu`)
- Vercel AI Gateway (`anthropic/claude-haiku-5.5`, bisa diganti lewat env `AI_MODEL`)

## Env
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# Lokal saja; di Vercel AI Gateway memakai OIDC otomatis
AI_GATEWAY_API_KEY=
```

## Struktur
- `src/data/bahan.ts` katalog harga bahan & alat, `src/data/resep.ts` resep orisinal
- `src/lib/hitung.ts` rumus HPP, harga saran, balik modal
- `src/app/(app)/*` halaman aplikasi, `src/app/toko/[slug]` toko publik, `src/app/api/ai` endpoint AI
- `supabase/schema.sql` skema database
