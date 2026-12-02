export type Menu = {
  id: string;
  nama: string;
  harga: number;
  modal: number;
  deskripsi: string | null;
  emoji: string | null;
  foto_url: string | null;
  tampil_toko: boolean;
  urutan: number;
};

export type Penjualan = {
  id: string;
  menu_id: string | null;
  nama_menu: string;
  tanggal: string;
  jumlah: number;
  harga: number;
  modal: number;
};

export function tglLokal(d = new Date()) {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
}
