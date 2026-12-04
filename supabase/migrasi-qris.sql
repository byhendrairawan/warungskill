-- QRIS di toko online: penjual menyimpan isi kode QRIS statisnya, pembeli melihat QRIS bernominal sesuai total belanja.
-- Jalankan sekali di Supabase > SQL Editor. Aman dijalankan ulang.
alter table public.toko add column if not exists qris text;
alter table public.toko drop constraint if exists toko_qris_len;
alter table public.toko add constraint toko_qris_len check (qris is null or (length(qris) between 30 and 512 and qris like '000201%'));

-- Fungsi toko publik ikut mengirim QRIS (kolom lain tetap sama). Jenis keluaran berubah, jadi dihapus dulu.
drop function if exists public.toko_publik(text);
create function public.toko_publik(p_slug text)
returns table(slug text, nama text, tagline text, whatsapp text, area text, cara_pesan text, warna text, qris text)
language sql stable security definer set search_path = '' as $$
  select t.slug, t.nama, t.tagline, t.whatsapp, t.area, t.cara_pesan, t.warna, t.qris
  from public.toko t where t.slug = lower(p_slug) and t.aktif limit 1;
$$;
revoke all on function public.toko_publik(text) from public;
grant execute on function public.toko_publik(text) to anon, authenticated;
