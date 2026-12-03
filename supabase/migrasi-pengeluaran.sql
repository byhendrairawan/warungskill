-- Catat pengeluaran usaha (belanja bahan, gas, sewa, dll.) untuk laporan untung rugi bulanan.
create table if not exists public.pengeluaran (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tanggal date not null default (now() at time zone 'Asia/Jakarta')::date,
  kategori text not null default 'lain',
  keterangan text,
  jumlah numeric not null,
  created_at timestamptz not null default now(),
  constraint pengeluaran_len check (
    kategori in ('bahan','kemasan','gas','sewa','transport','gaji','promosi','alat','lain')
    and length(coalesce(keterangan,'')) <= 120
    and jumlah > 0 and jumlah < 1000000000
  )
);
create index if not exists pengeluaran_user_tanggal on public.pengeluaran (user_id, tanggal);
alter table public.pengeluaran enable row level security;
drop policy if exists "own pengeluaran" on public.pengeluaran;
create policy "own pengeluaran" on public.pengeluaran for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
