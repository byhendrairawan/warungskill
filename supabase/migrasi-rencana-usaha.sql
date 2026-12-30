-- Rencana Usaha: satu rencana per akun, supaya sama di HP dan laptop.
-- Jalankan sekali di Supabase > SQL Editor. Aman dijalankan ulang: hanya menambah, tidak mengubah atau menghapus data lain.
-- Selama belum dijalankan, rencana tersimpan di perangkat dan fiturnya tetap jalan.
create table if not exists public.rencana_usaha (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  isi jsonb not null,
  diubah timestamptz not null default now(),
  constraint rencana_usaha_cek check (jsonb_typeof(isi) = 'object' and length(isi::text) <= 4000)
);
alter table public.rencana_usaha enable row level security;
drop policy if exists "own rencana_usaha" on public.rencana_usaha;
create policy "own rencana_usaha" on public.rencana_usaha for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.rencana_usaha from anon;
grant select, insert, update, delete on public.rencana_usaha to authenticated;
