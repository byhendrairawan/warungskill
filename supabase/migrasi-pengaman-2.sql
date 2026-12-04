-- Pengaman tambahan (audit 4 Des 2026). Aman dijalankan ulang.
-- Foto menu hanya boleh dari penyimpanan WarungSkill sendiri (bukan tautan gambar sembarang
-- yang akan tampil di toko publik).
alter table public.menu drop constraint if exists menu_foto_url_asal;
alter table public.menu add constraint menu_foto_url_asal check (
  foto_url is null
  or foto_url like 'https://igoqxacdejocpcxpgoqm.supabase.co/storage/v1/object/public/foto-menu/%'
);
