// Arti istilah usaha dalam bahasa sehari-hari, dengan satu contoh angka. Ditampilkan lewat components/Istilah.tsx.
export const ISTILAH = {
  hpp: { t: "HPP (modal per porsi)", isi: "Semua biaya untuk membuat satu porsi: bahan, kemasan, gas, dan tenaga.", contoh: "Sekali masak habis Rp100.000 dan jadi 50 risol, berarti HPP-nya Rp2.000 per risol." },
  margin: { t: "Target untung (margin)", isi: "Bagian dari harga jual yang jadi untungmu, dalam persen.", contoh: "Jual Rp5.000 dengan modal Rp3.000: untung Rp2.000, atau 40% dari harga jual." },
  susut: { t: "Susut", isi: "Bagian bahan yang dibeli tapi terbuang, seperti kulit, tulang, dan bonggol.", contoh: "Beli 1 kg kentang, setelah dikupas tinggal 850 gram. Susutnya 15%." },
  balikModal: { t: "Balik modal", isi: "Jumlah porsi yang harus laku sampai uang belanja dan alat kembali.", contoh: "Modal awal Rp200.000, untung Rp2.000 per porsi: balik modal setelah 100 porsi." },
  omzet: { t: "Uang masuk (omzet)", isi: "Semua uang hasil jualan, sebelum dikurangi modal. Ini belum untung.", contoh: "Laku 20 porsi seharga Rp5.000: uang masuk Rp100.000." },
  untungBersih: { t: "Untung bersih", isi: "Uang masuk dikurangi semua uang keluar yang kamu catat.", contoh: "Uang masuk Rp3.000.000, uang keluar Rp2.100.000: untung bersih Rp900.000." },
  biayaTetap: { t: "Biaya tetap", isi: "Biaya yang tetap dibayar walaupun sedang tidak jualan, seperti sewa, gaji, dan listrik." },
  komisi: { t: "Komisi aplikasi", isi: "Potongan GoFood, GrabFood, atau ShopeeFood dari harga menu.", contoh: "Harga Rp10.000 dengan komisi 20%: yang kamu terima Rp8.000." },
} satisfies Record<string, { t: string; isi: string; contoh?: string }>;
export type KunciIstilah = keyof typeof ISTILAH;
