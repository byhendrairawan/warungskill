-- Pengaman & perbaikan database (audit 5 Des 2026). Aman dijalankan ulang.
-- Sudah termasuk isi migrasi-pengaman-2.sql, jadi cukup jalankan file ini saja.

-- 1. Foto menu hanya boleh dari penyimpanan WarungSkill sendiri (bukan tautan gambar sembarang
--    yang akan tampil di toko publik). (Sama dengan migrasi-pengaman-2.sql)
alter table public.menu drop constraint if exists menu_foto_url_asal;
alter table public.menu add constraint menu_foto_url_asal check (
  foto_url is null
  or foto_url like 'https://igoqxacdejocpcxpgoqm.supabase.co/storage/v1/object/public/foto-menu/%'
);

-- 2. Pendaftaran tidak boleh gagal hanya karena nama di formulir kepanjangan
--    (batas kolom nama 80 huruf; sebelumnya pendaftaran lewat API langsung bisa error 500).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nama)
  values (new.id, nullif(left(btrim(coalesce(new.raw_user_meta_data->>'nama', '')), 80), ''))
  on conflict (id) do nothing;
  return new;
end; $$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
