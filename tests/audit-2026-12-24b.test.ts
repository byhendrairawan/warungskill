// Audit kedua 2026-12-24: isian angka, pembulatan harga, struk, nomor WA, kasbon, kasir, stok, urutan menu.
import { describe, expect, it, vi } from "vitest";
import { BAHAN, BAHAN_MAP } from "@/data/bahan";
import { ISTILAH } from "@/data/istilah";
import { hargaOjol, hargaPaket, hargaReseller } from "@/lib/harga";
import { balikModal, hargaSaran } from "@/lib/hitung";
import { kemasanIkutPorsi, type ItemHpp } from "@/lib/hpp";
import { jadikanMenu } from "@/lib/jadikan-menu";
import { kelompokKasbon } from "@/lib/kasbon";
import { ringkasBelanja } from "@/lib/pelanggan";
import { cocokCari, type Pesanan } from "@/lib/pesanan";
import { ketikAngka, letakKursor, tampilAngka } from "@/lib/satuan";
import { bulatStok, langkahStok } from "@/lib/stok";
import { bacaStruk, cocokkanBahan, cocokkanStruk } from "@/lib/struk";
import { pilihanUang } from "@/lib/transaksi";
import { geser, urutanBaru, urutanBerubah } from "@/lib/urutan-menu";
import { cocokNomor, nomorWa } from "@/lib/wa";

describe("isian angka", () => {
  const uang = (t: string) => ketikAngka(t, false);
  it("menambah angka di belakang 15.000 menjadi 150.000, bukan 15", () => {
    expect(uang("15.0000")).toEqual({ teks: "150.000", nilai: 150000 });
  });
  it("menghapus satu angka dari 15.000 menjadi 1.500, bukan 15", () => {
    expect(uang("15.00")).toEqual({ teks: "1.500", nilai: 1500 });
  });
  it("koma, huruf, dan nol di depan", () => {
    expect(uang("15.000,00").nilai).toBe(15000);
    expect(uang("Rp 1.250.000").teks).toBe("1.250.000");
    expect(uang("007")).toEqual({ teks: "7", nilai: 7 });
    expect(uang("0")).toEqual({ teks: "0", nilai: 0 });
    expect(uang("")).toEqual({ teks: "", nilai: 0 });
  });
  it("angka desimal tetap bisa memakai koma dan titik ribuan", () => {
    expect(ketikAngka("0,", true)).toEqual({ teks: "0,", nilai: 0 });
    expect(ketikAngka("1.500,25", true).nilai).toBe(1500.25);
    expect(ketikAngka("-2,5kg", true).nilai).toBe(2.5);
  });
  it("kursor tetap di belakang angka yang sama setelah titik bergeser", () => {
    expect(letakKursor("150.000", 3)).toBe(3);
    expect(letakKursor("1.985.000", 3)).toBe(4);
    expect(letakKursor("1.500", 0)).toBe(0);
    expect(tampilAngka(0)).toBe("");
  });
});

describe("pembulatan harga", () => {
  it("harga yang sudah pas tidak naik Rp500 karena sisa pecahan", () => {
    expect(hargaSaran(2790, 7)).toBe(3000);
    expect(hargaOjol({ hpp: 30550, untung: 0, komisi: 6, biayaTambah: 0 }).harga).toBe(32500);
    expect(hargaSaran(2791, 7)).toBe(3500);
  });
  it("harga reseller dan paket yang pas tidak turun Rp500", () => {
    expect(hargaReseller({ hpp: 10000, hargaEcer: 45000, diskon: 30 }).harga).toBe(31500);
    expect(hargaPaket({ hpp: 10000, hargaSatuan: 45000, isi: 1, diskon: 30, biayaKemasan: 0 }).harga).toBe(31500);
  });
  it("balik modal", () => {
    expect(balikModal(200000, 2000)).toBe(100);
    expect(balikModal(200001, 2000)).toBe(101);
  });
});

describe("struk belanja", () => {
  const key = (n: string) => cocokkanBahan(n, BAHAN)?.key;
  it("nama yang mirip tidak salah bahan", () => {
    expect(key("Gula merah 500gr")).toBe("gula-merah");
    expect(key("GULA JAWA")).toBe("gula-merah");
    expect(key("Minyak wijen 100ml")).toBe("minyak-wijen");
    expect(key("Tepung terigu cakra 1kg")).toBe("terigu-protein-tinggi");
    expect(key("Telur asin")).toBe("telur-asin");
    expect(key("Kolang kaling")).toBe("kolang-kaling");
    expect(key("Krimer 500 gr")).toBe("krimer");
    expect(key("SKM Frisian Flag")).toBe("skm");
  });
  it("nama umum tetap ke bahan yang biasa", () => {
    expect(["Tepung terigu 1kg", "Telur 1kg", "Minyak goreng 2L", "Gula 1kg", "Bimoli 1L"].map(key)).toEqual(["terigu", "telur", "minyak", "gula-pasir", "minyak"]);
  });
  it("semua kunci sinonim ada di katalog", () => {
    for (const n of ["cakra", "kunci biru", "segitiga biru", "aci", "gula aren cair", "gula halus", "gulaku", "sunco", "kental manis", "palmia"]) expect(BAHAN_MAP[key(n)!], n).toBeTruthy();
  });
  it("jumlah di belakang nama dan harga berakhiran ,00", () => {
    expect(bacaStruk("Telur ayam x2 60.000")[0]).toMatchObject({ qty: 2, harga: 30000 });
    expect(bacaStruk("Margarin 200gr 9.500,00")[0].harga).toBe(9500);
    expect(bacaStruk("2 x Mayones 1kg 76.000")[0].harga).toBe(38000);
  });
  it("baris total dilewati, nama barang yang memuat potongan katanya tidak", () => {
    expect(bacaStruk("TOTAL 120.000\nTUNAI 150.000\nKEMBALIAN 30.000\nSubtotal 120.000")).toEqual([]);
    expect(bacaStruk("Kartuku bumbu 5.000")).toHaveLength(1);
    expect(cocokkanStruk("Gula pasir 500gr 10.000", BAHAN)[0].hargaPerKemasan).toBe(20000);
  });
});

describe("nomor WhatsApp", () => {
  it("nol di belakang kode negara dibuang", () => {
    expect(["+62 0812-3456-7890", "0062 812 3456 7890", "0812 3456 7890"].map(nomorWa)).toEqual(Array(3).fill("6281234567890"));
  });
  it("dicari dengan bentuk apa pun", () => {
    for (const q of ["0812 3456", "62812", "+62 812", "3456"]) expect(cocokNomor(q, "081234567890"), q).toBe(true);
    expect(cocokNomor("62", "081234567890")).toBe(false);
    expect(cocokNomor("bu 812", "081234567890")).toBe(false);
    expect(cocokNomor("0813", null)).toBe(false);
  });
});

const p = (x: Partial<Pesanan>): Pesanan => ({ id: "1", pelanggan_id: null, nama: "Bu Ani", wa: null, ambil_tgl: "2026-12-01", ambil_jam: null, items: [], total: 10000, dibayar: 0, status: "selesai", catatan: null, dicatat: true, ...x });
describe("kasbon dan pelanggan", () => {
  it("nama yang sama dengan dan tanpa pelanggan jadi satu orang", () => {
    const o = kelompokKasbon([p({ id: "1" }), p({ id: "2", pelanggan_id: "a", nama: "bu  ani", wa: "0812" })]);
    expect(o).toHaveLength(1);
    expect(o[0]).toMatchObject({ sisa: 20000, pelanggan_id: "a", wa: "0812" });
  });
  it("dua orang bernama sama tidak ditebak", () => {
    expect(kelompokKasbon([p({ id: "1" }), p({ id: "2", pelanggan_id: "a" }), p({ id: "3", pelanggan_id: "b" })])).toHaveLength(3);
  });
  it("utang pindahan buku tulis bukan pesanan", () => {
    expect(ringkasBelanja([{ pelanggan_id: "a", total: 5000, ambil_tgl: "2026-12-01", catatan: "Utang lama" }])).toEqual({});
  });
  it("pesanan dicari lewat nomor berformat lain", () => {
    expect(cocokCari(p({ wa: "6281234567890" }), "0812 3456")).toBe(true);
  });
});

describe("kasir, stok, HPP", () => {
  it("total besar tetap punya pilihan uang yang masuk akal", () => {
    expect(pilihanUang(115000)).toEqual([115000, 120000, 150000, 200000]);
    expect(pilihanUang(8000)).toEqual([8000, 10000, 20000, 50000]);
    expect(pilihanUang(100000)).toEqual([100000, 110000, 150000, 200000]);
    for (const t of [500, 23000, 50000, 987500]) {
      const u = pilihanUang(t);
      expect(new Set(u).size).toBe(u.length);
      expect(u.slice(1).every((x) => x > t)).toBe(true);
    }
  });
  it("stok kg naik turun setengah, tiga angka di belakang koma tidak hilang", () => {
    expect([langkahStok("gram"), langkahStok("kg"), langkahStok("butir")]).toEqual([100, 0.5, 1]);
    expect(bulatStok(1.125 + 0.5)).toBe(1.625);
    expect(bulatStok(-1)).toBe(0);
  });
  it("kemasan ikut jumlah porsi hanya bila tadinya sama", () => {
    const it = (jenis: ItemHpp["jenis"], pakai: number): ItemHpp => ({ id: `${jenis}${pakai}`, nama: "x", jenis, pakai, satuan: "pcs", isiBeli: 50, hargaBeli: 1 });
    const d = [it("kemasan", 20), it("kemasan", 1), it("bahan", 20)];
    expect(kemasanIkutPorsi(d, 20, 40).map((i) => i.pakai)).toEqual([40, 1, 20]);
    expect(kemasanIkutPorsi(d, 20, 0)).toBe(d);
  });
});

describe("menu", () => {
  it("menggeser dan mengirim hanya yang berubah", () => {
    const d = [{ id: "a", urutan: 1 }, { id: "b", urutan: 2 }, { id: "c", urutan: 3 }];
    expect(urutanBerubah(geser(d, 2, -1))).toEqual([{ id: "c", urutan: 2 }, { id: "b", urutan: 3 }]);
    expect(geser(d, 0, -1)).toBe(d);
    expect([urutanBaru(d), urutanBaru([{ urutan: 0 }]), urutanBaru([])]).toEqual([4, 0, 0]);
  });
  const klien = (ada: object[]) => {
    const catat: [string, unknown][] = [];
    const sb = { from: () => ({
      select: () => ({ ilike: () => ({ limit: async () => ({ data: ada, error: null }) }) }),
      update: (x: unknown) => ({ eq: async () => (catat.push(["update", x]), { error: null }) }),
      insert: async (x: unknown) => (catat.push(["insert", x]), { error: null }),
    }) };
    return { sb: sb as never, catat };
  };
  it("menu bernama sama diperbarui setelah ditanya, tidak dibuat kembar", async () => {
    const baru = { nama: "Risol", harga: 5000, modal: 2000 };
    const k = klien([{ id: "1", nama: "Risol", harga: 4000, modal: 1500 }]);
    expect(await jadikanMenu(k.sb, baru, async () => false)).toBeNull();
    expect(k.catat).toEqual([]);
    expect(await jadikanMenu(k.sb, baru, async () => true)).toBe("diperbarui");
    expect(k.catat).toEqual([["update", { harga: 5000, modal: 2000 }]]);
    const tanya = vi.fn();
    const n = klien([]);
    expect(await jadikanMenu(n.sb, baru, tanya)).toBe("baru");
    expect(tanya).not.toHaveBeenCalled();
    expect(n.catat[0][0]).toBe("insert");
  });
});

it("contoh di Arti istilah dihitung benar", () => {
  expect(ISTILAH.hpp.contoh).toContain("Rp2.000");
  expect(100000 / 50).toBe(2000);
  expect(2000 / 5000).toBe(0.4);
  expect(balikModal(200000, 2000)).toBe(100);
});
