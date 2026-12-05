// Batas panjang isian. HARUS sama dengan aturan (constraint) di database
// (supabase/migrasi-pengaman.sql), supaya pengguna tidak mendapat error "gagal menyimpan"
// yang membingungkan karena teksnya kepanjangan.
export const BATAS = {
  profil: { nama: 80, nama_usaha: 80, whatsapp: 20, kota: 60 },
  toko: { nama: 80, tagline: 120, area: 80, cara_pesan: 300 },
  menu: { nama: 80, deskripsi: 300, emoji: 16 },
  hpp: { nama: 100, satuan: 30 },
  pengeluaran: { keterangan: 120 },
  pelanggan: { nama: 80, wa: 20, catatan: 200, tag: 40 },
  pesanan: { nama: 80, wa: 20, catatan: 300 },
  stok: { nama: 80, satuan: 20 },
} as const;
