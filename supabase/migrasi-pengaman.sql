-- 1. Toko publik: hanya kolom aman lewat fungsi
drop policy if exists "toko publik" on public.toko;
drop policy if exists "menu toko publik" on public.menu;

create or replace function public.toko_publik(p_slug text)
returns table(slug text, nama text, tagline text, whatsapp text, area text, cara_pesan text, warna text)
language sql stable security definer set search_path = '' as $$
  select t.slug, t.nama, t.tagline, t.whatsapp, t.area, t.cara_pesan, t.warna
  from public.toko t where t.slug = lower(p_slug) and t.aktif limit 1;
$$;

create or replace function public.menu_toko(p_slug text)
returns table(id uuid, nama text, harga numeric, deskripsi text, emoji text, foto_url text)
language sql stable security definer set search_path = '' as $$
  select m.id, m.nama, m.harga, m.deskripsi, m.emoji, m.foto_url
  from public.menu m join public.toko t on t.user_id = m.user_id
  where t.slug = lower(p_slug) and t.aktif and m.tampil_toko
  order by m.urutan, m.nama limit 200;
$$;
revoke all on function public.toko_publik(text) from public;
revoke all on function public.menu_toko(text) from public;
grant execute on function public.toko_publik(text) to anon, authenticated;
grant execute on function public.menu_toko(text) to anon, authenticated;

-- 2. Batas panjang & format data
alter table public.profiles add constraint profiles_len check (length(coalesce(nama,''))<=80 and length(coalesce(nama_usaha,''))<=80 and length(coalesce(whatsapp,''))<=20 and length(coalesce(kota,''))<=60 and length(coalesce(checklist::text,''))<=4000);
alter table public.harga_bahan add constraint harga_bahan_len check (length(bahan_key)<=60 and isi_beli>0 and harga_beli>=0 and harga_beli<100000000);
alter table public.hpp add constraint hpp_len check (length(nama)<=100 and length(coalesce(satuan,''))<=30 and length(items::text)<=60000 and porsi between 1 and 100000);
alter table public.menu add constraint menu_len check (length(nama)<=80 and length(coalesce(deskripsi,''))<=300 and length(coalesce(emoji,''))<=16 and length(coalesce(foto_url,''))<=500 and harga>=0 and harga<100000000 and coalesce(modal,0)>=0);
alter table public.penjualan add constraint penjualan_len check (length(nama_menu)<=80 and jumlah between 0 and 100000 and harga>=0 and coalesce(modal,0)>=0);
alter table public.toko add constraint toko_len check (slug ~ '^[a-z0-9-]{3,40}$' and length(nama)<=80 and length(coalesce(tagline,''))<=120 and whatsapp ~ '^[0-9]{9,15}$' and length(coalesce(area,''))<=80 and length(coalesce(cara_pesan,''))<=300 and warna ~ '^#[0-9a-fA-F]{6}$');
alter table public.favorit add constraint favorit_len check (length(resep_slug)<=80);

-- 3. Foto: maks 3MB, hanya gambar
update storage.buckets set file_size_limit = 3145728, allowed_mime_types = array['image/jpeg','image/png','image/webp'] where id = 'foto-menu';

-- 4. Penjualan hanya boleh merujuk menu milik sendiri
create or replace function public.cek_menu_milik() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.menu_id is not null and not exists (select 1 from public.menu m where m.id = new.menu_id and m.user_id = new.user_id) then
    raise exception 'menu tidak valid';
  end if;
  return new;
end $$;
revoke all on function public.cek_menu_milik() from public, anon, authenticated;
drop trigger if exists penjualan_cek_menu on public.penjualan;
create trigger penjualan_cek_menu before insert or update on public.penjualan for each row execute function public.cek_menu_milik();

-- 5. Kuota AI harian per pengguna
create table if not exists public.pemakaian_ai (
  user_id uuid not null references auth.users(id) on delete cascade,
  tanggal date not null default (now() at time zone 'Asia/Jakarta')::date,
  jumlah int not null default 0,
  primary key (user_id, tanggal)
);
alter table public.pemakaian_ai enable row level security;
create policy "lihat pemakaian sendiri" on public.pemakaian_ai for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.pakai_ai(batas int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); n int;
begin
  if uid is null then return false; end if;
  insert into public.pemakaian_ai(user_id, tanggal, jumlah)
  values (uid, (now() at time zone 'Asia/Jakarta')::date, 1)
  on conflict (user_id, tanggal) do update set jumlah = public.pemakaian_ai.jumlah + 1
  returning jumlah into n;
  return n <= batas;
end $$;
revoke all on function public.pakai_ai(int) from public, anon;
grant execute on function public.pakai_ai(int) to authenticated;
