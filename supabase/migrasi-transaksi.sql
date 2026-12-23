-- Riwayat transaksi kasir (metode bayar, batalkan, struk) dan pencatatan jualan yang tidak bisa dobel.
-- Aman dijalankan ulang: hanya menambah tabel & fungsi, tidak mengubah atau menghapus data yang ada.
--
-- Kenapa lewat fungsi: dulu HP membaca total hari itu, menyimpan baris baru, lalu menghapus baris lama
-- (4 permintaan terpisah). Sinyal putus di tengahnya membuat porsi terhitung dobel. Sekarang satu
-- permintaan = satu transaksi database, dan id yang dibuat di HP membuat kiriman ulang diabaikan.

create table if not exists public.transaksi (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tanggal date not null,
  waktu timestamptz not null default now(),
  items jsonb not null,
  total numeric not null default 0,
  metode text not null default 'tunai',
  diterima numeric,
  dibatalkan timestamptz,
  created_at timestamptz not null default now(),
  constraint transaksi_cek check (
    metode in ('tunai','qris','transfer','pesanan')
    and jsonb_typeof(items) = 'array' and length(items::text) <= 40000
    and total >= 0 and total < 100000000000
    and (diterima is null or (diterima >= 0 and diterima < 100000000000))
  )
);
create index if not exists transaksi_user_tanggal on public.transaksi (user_id, tanggal);
alter table public.transaksi enable row level security;
drop policy if exists "own transaksi" on public.transaksi;
create policy "own transaksi" on public.transaksi for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.transaksi from anon;
grant select, insert, update, delete on public.transaksi to authenticated;

-- Kurangi porsi satu menu di satu tanggal. Baris dengan harga yang sama dikurangi lebih dulu.
create or replace function public.kurangi_penjualan(p_tanggal date, p_menu uuid, p_nama text, p_harga numeric, p_jumlah int)
returns void language plpgsql security invoker set search_path = '' as $$
declare r record; sisa int := p_jumlah;
begin
  for r in
    select p.id, p.jumlah from public.penjualan p
    where p.user_id = (select auth.uid()) and p.tanggal = p_tanggal
      and ((p_menu is not null and p.menu_id = p_menu) or (p.menu_id is null and p.nama_menu = p_nama))
    order by (p.harga = p_harga) desc, p.created_at desc
  loop
    exit when sisa <= 0;
    if r.jumlah <= sisa then delete from public.penjualan where id = r.id;
    else update public.penjualan set jumlah = jumlah - sisa where id = r.id;
    end if;
    sisa := sisa - r.jumlah;
  end loop;
end $$;

-- Tambah porsi satu menu di satu tanggal. Harga berbeda dicatat di baris terpisah, supaya mengganti
-- harga menu tidak mengubah untung dari porsi yang sudah terjual.
create or replace function public.tambah_penjualan(p_tanggal date, p_menu uuid, p_nama text, p_harga numeric, p_modal numeric, p_jumlah int)
returns void language plpgsql security invoker set search_path = '' as $$
declare v_menu uuid; v_id uuid;
begin
  -- Menu yang sudah dihapus tetap boleh dicatat (mis. transaksi offline yang baru terkirim)
  select m.id into v_menu from public.menu m where m.id = p_menu and m.user_id = (select auth.uid());
  select p.id into v_id from public.penjualan p
  where p.user_id = (select auth.uid()) and p.tanggal = p_tanggal and p.menu_id is not distinct from v_menu
    and p.nama_menu = left(p_nama, 80) and p.harga = p_harga and p.modal = p_modal
  limit 1;
  if v_id is not null then
    update public.penjualan set jumlah = jumlah + p_jumlah where id = v_id;
  else
    insert into public.penjualan (menu_id, nama_menu, tanggal, jumlah, harga, modal)
    values (v_menu, left(p_nama, 80), p_tanggal, p_jumlah, p_harga, p_modal);
  end if;
end $$;

-- Catat satu transaksi. Mengembalikan false bila id ini sudah pernah tercatat (kiriman ulang).
create or replace function public.catat_transaksi(p_id uuid, p_tanggal date, p_items jsonb, p_metode text default 'tunai', p_diterima numeric default null, p_waktu timestamptz default now())
returns boolean language plpgsql security invoker set search_path = '' as $$
declare uid uuid := (select auth.uid()); i record; t numeric;
begin
  if uid is null then raise exception 'not authorized' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text || p_tanggal::text, 0));
  select coalesce(sum(x.jumlah * x.harga), 0) into t
  from pg_catalog.jsonb_to_recordset(p_items) as x(jumlah int, harga numeric) where x.jumlah > 0;
  insert into public.transaksi (id, tanggal, waktu, items, total, metode, diterima)
  values (p_id, p_tanggal, coalesce(p_waktu, now()), p_items, t, p_metode, p_diterima)
  on conflict (id) do nothing;
  if not found then return false; end if;
  for i in select * from pg_catalog.jsonb_to_recordset(p_items) as x(menu_id uuid, nama text, jumlah int, harga numeric, modal numeric) loop
    if i.jumlah > 0 then
      perform public.tambah_penjualan(p_tanggal, i.menu_id, i.nama, coalesce(i.harga, 0), coalesce(i.modal, 0), i.jumlah);
    end if;
  end loop;
  return true;
end $$;

-- Batalkan transaksi kasir: porsinya dikurangi dari catatan jualan hari itu. Transaksi tetap ada di riwayat.
create or replace function public.batal_transaksi(p_id uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare uid uuid := (select auth.uid()); v public.transaksi; i record;
begin
  select * into v from public.transaksi where id = p_id and user_id = uid;
  if v.id is null then return false; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text || v.tanggal::text, 0));
  update public.transaksi set dibatalkan = now()
  where id = p_id and user_id = uid and dibatalkan is null and metode <> 'pesanan';
  if not found then return false; end if;
  for i in select * from pg_catalog.jsonb_to_recordset(v.items) as x(menu_id uuid, nama text, jumlah int, harga numeric) loop
    if i.jumlah > 0 then
      perform public.kurangi_penjualan(v.tanggal, i.menu_id, left(i.nama, 80), coalesce(i.harga, 0), i.jumlah);
    end if;
  end loop;
  return true;
end $$;

-- Rekap harian: samakan total porsi tiap menu dengan angka yang diketik. Hanya selisihnya yang ditulis,
-- jadi menu yang angkanya tidak diubah tetap memakai harga saat terjual.
create or replace function public.simpan_rekap(p_tanggal date, p_items jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare uid uuid := (select auth.uid()); i record; ada int;
begin
  if uid is null then raise exception 'not authorized' using errcode = '42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text || p_tanggal::text, 0));
  for i in select * from pg_catalog.jsonb_to_recordset(p_items) as x(menu_id uuid, nama text, jumlah int, harga numeric, modal numeric) loop
    select coalesce(sum(p.jumlah), 0) into ada from public.penjualan p
    where p.user_id = uid and p.tanggal = p_tanggal and p.menu_id = i.menu_id;
    if i.jumlah > ada then
      perform public.tambah_penjualan(p_tanggal, i.menu_id, i.nama, coalesce(i.harga, 0), coalesce(i.modal, 0), i.jumlah - ada);
    elsif i.jumlah < ada then
      -- nama null: jangan ikut mengurangi catatan menu lain yang sudah dihapus
      perform public.kurangi_penjualan(p_tanggal, i.menu_id, null, coalesce(i.harga, 0), ada - greatest(i.jumlah, 0));
    end if;
  end loop;
end $$;

revoke all on function public.kurangi_penjualan(date, uuid, text, numeric, int) from public, anon;
revoke all on function public.tambah_penjualan(date, uuid, text, numeric, numeric, int) from public, anon;
revoke all on function public.catat_transaksi(uuid, date, jsonb, text, numeric, timestamptz) from public, anon;
revoke all on function public.batal_transaksi(uuid) from public, anon;
revoke all on function public.simpan_rekap(date, jsonb) from public, anon;
grant execute on function public.kurangi_penjualan(date, uuid, text, numeric, int) to authenticated;
grant execute on function public.tambah_penjualan(date, uuid, text, numeric, numeric, int) to authenticated;
grant execute on function public.catat_transaksi(uuid, date, jsonb, text, numeric, timestamptz) to authenticated;
grant execute on function public.batal_transaksi(uuid) to authenticated;
grant execute on function public.simpan_rekap(date, jsonb) to authenticated;

-- Saran Supabase: menghapus pelanggan tidak perlu memindai seluruh pesanan
create index if not exists pesanan_pelanggan on public.pesanan (pelanggan_id);
