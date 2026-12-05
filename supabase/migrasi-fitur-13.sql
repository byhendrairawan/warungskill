-- Fitur tambahan WarungSkill: pesanan PO, daftar pelanggan, stok bahan, dan program referral.
-- Jalankan sekali di Supabase > SQL Editor. Aman dijalankan ulang (hanya menambah, tidak menghapus data).
-- Selama SQL ini belum dijalankan, halaman terkait menampilkan pesan "fitur belum diaktifkan" dan bagian lain app tetap jalan.

-- 1. Daftar pelanggan
create table if not exists public.pelanggan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nama text not null,
  wa text,
  catatan text,
  tag text,
  created_at timestamptz not null default now(),
  constraint pelanggan_len check (
    length(nama) between 1 and 80 and length(coalesce(wa,'')) <= 20
    and length(coalesce(catatan,'')) <= 200 and length(coalesce(tag,'')) <= 40
  )
);
create index if not exists pelanggan_user on public.pelanggan (user_id, nama);
alter table public.pelanggan enable row level security;
drop policy if exists "own pelanggan" on public.pelanggan;
create policy "own pelanggan" on public.pelanggan for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 2. Pesanan (pre-order) dengan DP / lunas
create table if not exists public.pesanan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pelanggan_id uuid references public.pelanggan(id) on delete set null,
  nama text not null,
  wa text,
  ambil_tgl date not null,
  ambil_jam text,
  items jsonb not null default '[]'::jsonb,
  total numeric not null default 0,
  dibayar numeric not null default 0,
  status text not null default 'baru',
  catatan text,
  dicatat boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pesanan_len check (
    length(nama) between 1 and 80 and length(coalesce(wa,'')) <= 20 and length(coalesce(ambil_jam,'')) <= 10
    and length(coalesce(catatan,'')) <= 300 and length(items::text) <= 20000
    and status in ('baru','selesai','batal')
    and total >= 0 and total < 1000000000 and dibayar >= 0 and dibayar < 1000000000
  )
);
create index if not exists pesanan_user_tgl on public.pesanan (user_id, ambil_tgl);
alter table public.pesanan enable row level security;
drop policy if exists "own pesanan" on public.pesanan;
create policy "own pesanan" on public.pesanan for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 3. Stok bahan dengan batas minimum (peringatan hampir habis)
create table if not exists public.stok_bahan (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nama text not null,
  satuan text not null default 'gram',
  jumlah numeric not null default 0,
  batas numeric not null default 0,
  updated_at timestamptz not null default now(),
  constraint stok_len check (
    length(nama) between 1 and 80 and length(satuan) <= 20
    and jumlah >= 0 and jumlah < 1000000000 and batas >= 0 and batas < 1000000000
  )
);
create index if not exists stok_user on public.stok_bahan (user_id, nama);
alter table public.stok_bahan enable row level security;
drop policy if exists "own stok" on public.stok_bahan;
create policy "own stok" on public.stok_bahan for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 4. Program referral: tiap pengguna punya kode, teman yang daftar lewat link tercatat.
create table if not exists public.referral_kode (
  user_id uuid primary key references auth.users(id) on delete cascade,
  kode text not null unique,
  created_at timestamptz not null default now(),
  constraint referral_kode_fmt check (kode ~ '^[a-z0-9]{6,12}$')
);
alter table public.referral_kode enable row level security;
drop policy if exists "lihat kode sendiri" on public.referral_kode;
create policy "lihat kode sendiri" on public.referral_kode for select to authenticated using ((select auth.uid()) = user_id);

create table if not exists public.referral (
  id uuid primary key default gen_random_uuid(),
  pengajak uuid not null references auth.users(id) on delete cascade,
  diajak uuid not null unique references auth.users(id) on delete cascade,
  status text not null default 'daftar',
  komisi numeric not null default 0,
  created_at timestamptz not null default now(),
  constraint referral_status check (status in ('daftar','beli','dibayar') and komisi >= 0)
);
create index if not exists referral_pengajak on public.referral (pengajak);
alter table public.referral enable row level security;
drop policy if exists "lihat referral sendiri" on public.referral;
-- Pengajak hanya melihat tanggal & status, bukan identitas temannya (tabel tidak menyimpan nama/email).
create policy "lihat referral sendiri" on public.referral for select to authenticated using ((select auth.uid()) = pengajak);
-- Tidak ada izin insert/update untuk pengguna: hanya lewat fungsi di bawah (atau oleh pemilik app di dasbor).

-- Ambil (atau buat) kode referral milik pengguna yang sedang masuk
create or replace function public.kode_referral_saya() returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); k text; coba int := 0;
begin
  if uid is null then return null; end if;
  select kode into k from public.referral_kode where user_id = uid;
  if k is not null then return k; end if;
  loop
    k := substr(md5(random()::text || clock_timestamp()::text), 1, 7);
    begin
      insert into public.referral_kode(user_id, kode) values (uid, k);
      return k;
    exception when unique_violation then
      select kode into k from public.referral_kode where user_id = uid;
      if k is not null then return k; end if;
      coba := coba + 1;
      if coba > 5 then raise; end if;
    end;
  end loop;
end $$;
revoke all on function public.kode_referral_saya() from public, anon;
grant execute on function public.kode_referral_saya() to authenticated;

-- Catat bahwa pengguna baru (akun maks. 7 hari) diajak oleh pemilik kode. Sekali saja per akun, tidak bisa mengajak diri sendiri.
create or replace function public.klaim_referral(p_kode text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); ajak uuid; dibuat timestamptz;
begin
  if uid is null or p_kode is null or p_kode !~ '^[a-z0-9]{6,12}$' then return false; end if;
  select user_id into ajak from public.referral_kode where kode = p_kode;
  if ajak is null or ajak = uid then return false; end if;
  select created_at into dibuat from auth.users where id = uid;
  if dibuat is null or dibuat < now() - interval '7 days' then return false; end if;
  insert into public.referral(pengajak, diajak) values (ajak, uid) on conflict (diajak) do nothing;
  return found;
end $$;
revoke all on function public.klaim_referral(text) from public, anon;
grant execute on function public.klaim_referral(text) to authenticated;
