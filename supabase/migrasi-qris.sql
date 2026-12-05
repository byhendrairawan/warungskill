-- QRIS di toko online: penjual menyimpan isi kode QRIS statisnya, pembeli melihat QRIS bernominal sesuai total belanja.
-- Jalankan sekali di Supabase > SQL Editor. Aman dijalankan ulang dan hanya menambah (tidak mengubah fungsi yang sudah ada).
alter table public.toko add column if not exists qris text;
alter table public.toko drop constraint if exists toko_qris_len;
alter table public.toko add constraint toko_qris_len check (qris is null or (length(qris) between 30 and 512 and qris like '000201%'));

-- QRIS toko publik dibaca lewat fungsi sendiri, jadi fungsi toko_publik tidak perlu diubah.
create or replace function public.toko_qris(p_slug text)
returns text
language sql stable security definer set search_path = '' as $$
  select t.qris from public.toko t where t.slug = lower(p_slug) and t.aktif limit 1;
$$;
revoke all on function public.toko_qris(text) from public;
grant execute on function public.toko_qris(text) to anon, authenticated;
