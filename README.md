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

## Melacak & memperbaiki error

Semua error tercatat otomatis di **Vercel > Project warungskill > Logs** sebagai satu baris JSON:

| `tipe` | Asal |
| --- | --- |
| `galat-klien` | Error di HP/browser pengguna (dikirim lewat `/api/galat`, data pribadi disamarkan) |
| `galat-server` | Error di server/halaman (`src/instrumentation.ts`) |
| `galat-ai` | Fitur AI gagal (`/api/ai`) |

Pengguna melihat **kode error** (mis. `kode: FXWBCM`) di layar. Cari kode itu di Logs untuk menemukan pesan,
halaman, dan versi rilis (`rilis`) tempat error terjadi.

Aturan di kode supaya error tidak diam-diam:

- Muat data dengan `ambil()` / `ambilSemua()` dari `src/lib/db.ts` (melempar error, bukan "data kosong").
  `ambilSemua()` wajib untuk laporan: Supabase hanya mengirim 1.000 baris per permintaan.
- Tampilkan kegagalan memuat dengan `<GagalMuat>` (ada tombol "Coba lagi"), jangan biarkan daftar kosong.
- Pesan untuk pengguna lewat `pesanGalat()`; error tak terduga otomatis dilaporkan.
- Batas panjang isian ada di `src/lib/batas.ts` dan harus sama dengan constraint database.
- Cek sebelum push: `npm run cek` (TypeScript + ESLint + tes).
