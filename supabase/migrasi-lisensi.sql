-- Sistem lisensi WarungSkill: hanya pembeli yang bisa memakai app.
-- Jalankan sekali di Supabase > SQL Editor. Aman dijalankan ulang (hanya menambah, tidak menghapus data).
-- Selama SQL ini belum dijalankan, app tetap terbuka seperti biasa (gerbang lisensi belum aktif).
--
-- PENTING: ganti EMAIL_ADMIN di bagian 6 dengan email akun WarungSkill milikmu sebelum menjalankan.

-- 1. Lisensi: satu baris per pembeli (email). Tidak bisa dibaca/diubah langsung dari app,
--    hanya lewat fungsi di bawah dan server (kunci service role).
create table if not exists public.lisensi (
  id bigint generated always as identity primary key,
  email text not null unique,
  user_id uuid unique references auth.users(id) on delete set null,
  status text not null default 'aktif',
  paket text not null default 'lifetime',
  sumber text not null default 'manual',
  order_id text unique,
  nama text,
  whatsapp text,
  catatan text,
  dibuat timestamptz not null default now(),
  diubah timestamptz not null default now(),
  constraint lisensi_cek check (
    email = lower(email) and length(email) between 3 and 254
    and status in ('aktif', 'dicabut')
    and sumber in ('manual', 'webhook', 'lama')
    and length(paket) <= 40 and length(coalesce(order_id,'')) <= 120
    and length(coalesce(nama,'')) <= 120 and length(coalesce(whatsapp,'')) <= 20
    and length(coalesce(catatan,'')) <= 500
  )
);
alter table public.lisensi enable row level security;
-- (sengaja tanpa policy: app tidak bisa membaca daftar pembeli)

-- 2. Admin app (kamu). Boleh membaca baris sendiri supaya app tahu menampilkan menu Admin.
create table if not exists public.admin_app (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admin_app enable row level security;
drop policy if exists "baca admin sendiri" on public.admin_app;
create policy "baca admin sendiri" on public.admin_app for select to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Perangkat aktif per akun (maksimal 2 dalam 30 hari terakhir)
create table if not exists public.perangkat (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  nama text not null default 'Perangkat',
  terakhir_aktif timestamptz not null default now(),
  dibuat timestamptz not null default now(),
  constraint perangkat_len check (length(nama) <= 80)
);
create index if not exists perangkat_user on public.perangkat (user_id, terakhir_aktif desc);
alter table public.perangkat enable row level security;
drop policy if exists "lihat perangkat sendiri" on public.perangkat;
create policy "lihat perangkat sendiri" on public.perangkat for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "hapus perangkat sendiri" on public.perangkat;
create policy "hapus perangkat sendiri" on public.perangkat for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 4. Catatan mentah webhook pembayaran (untuk melacak bila ada pembeli yang belum masuk)
create table if not exists public.pembelian_log (
  id bigint generated always as identity primary key,
  sumber text,
  order_id text,
  email text,
  hasil text,
  isi jsonb,
  dibuat timestamptz not null default now()
);
alter table public.pembelian_log enable row level security;
alter table public.pembelian_log add column if not exists event text;
alter table public.pembelian_log add column if not exists event_id text;
alter table public.pembelian_log add column if not exists pesanan_id text;
create unique index if not exists pembelian_log_event_id on public.pembelian_log (event_id) where event_id is not null;
create index if not exists pembelian_log_pesanan on public.pembelian_log (pesanan_id, event);

-- 5. Fungsi pengecek yang dipanggil app setiap dibuka
create or replace function public.lisensi_aktif()
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_email text;
begin
  if v_uid is null then return false; end if;
  if exists (select 1 from public.admin_app where user_id = v_uid) then return true; end if;
  select lower(email) into v_email from auth.users where id = v_uid;
  return exists (
    select 1 from public.lisensi l
    where l.status = 'aktif' and (l.user_id = v_uid or (l.user_id is null and l.email = v_email))
  );
end $$;

create or replace function public.cek_lisensi(p_perangkat uuid, p_nama text default 'Perangkat')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_lis public.lisensi;
  v_admin boolean;
  v_jumlah int;
  MAKS constant int := 2;
begin
  if v_uid is null then return jsonb_build_object('status', 'tamu'); end if;
  select lower(email) into v_email from auth.users where id = v_uid;
  v_admin := exists (select 1 from public.admin_app where user_id = v_uid);

  select * into v_lis from public.lisensi where user_id = v_uid limit 1;
  if not found then
    select * into v_lis from public.lisensi where email = v_email and user_id is null limit 1;
    if found then
      update public.lisensi set user_id = v_uid, diubah = now() where id = v_lis.id;
    end if;
  end if;

  if not v_admin then
    if v_lis.id is null then return jsonb_build_object('status', 'belum_beli', 'email', v_email); end if;
    if v_lis.status <> 'aktif' then return jsonb_build_object('status', 'dicabut', 'email', v_email); end if;
  end if;

  if p_perangkat is null then
    return jsonb_build_object('status', 'aktif', 'admin', v_admin);
  end if;

  if exists (select 1 from public.perangkat where id = p_perangkat and user_id = v_uid) then
    update public.perangkat set terakhir_aktif = now() where id = p_perangkat;
  else
    select count(*) into v_jumlah from public.perangkat
      where user_id = v_uid and terakhir_aktif > now() - interval '30 days';
    if v_jumlah >= MAKS and not v_admin then
      return jsonb_build_object(
        'status', 'perangkat_penuh', 'maks', MAKS,
        'perangkat', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nama', nama, 'terakhir_aktif', terakhir_aktif) order by terakhir_aktif desc), '[]'::jsonb)
                      from public.perangkat where user_id = v_uid and terakhir_aktif > now() - interval '30 days')
      );
    end if;
    insert into public.perangkat (id, user_id, nama)
      values (p_perangkat, v_uid, left(coalesce(nullif(trim(p_nama), ''), 'Perangkat'), 80))
      on conflict (id) do nothing;
    if not found then
      -- id perangkat sudah dipakai akun lain: tolak tanpa membocorkan apa pun
      return jsonb_build_object('status', 'perangkat_baru');
    end if;
  end if;
  return jsonb_build_object('status', 'aktif', 'admin', v_admin);
end $$;

revoke all on function public.lisensi_aktif() from public, anon;
revoke all on function public.cek_lisensi(uuid, text) from public, anon;
grant execute on function public.lisensi_aktif() to authenticated;
grant execute on function public.cek_lisensi(uuid, text) to authenticated;

-- 6. Jadikan akunmu admin (ganti EMAIL_ADMIN dengan email akun WarungSkill-mu)
insert into public.admin_app (user_id)
  select id from auth.users where lower(email) = lower('EMAIL_ADMIN')
  on conflict do nothing;

-- 7. Akun yang sudah ada sebelum sistem lisensi tetap bisa masuk (ditandai 'lama').
--    Hapus bagian ini bila akun-akun lama hanya akun coba-coba dan tidak perlu akses.
insert into public.lisensi (email, user_id, sumber, catatan)
  select lower(email), id, 'lama', 'Akun sebelum sistem lisensi'
  from auth.users where email is not null
  on conflict do nothing;
