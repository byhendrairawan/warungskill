import { describe, expect, it } from "vitest";
import { bacaAngka, beratKotor, faktorSatuan, isiMencurigakan, isiTerlaluBesar, konversi, pilihanSatuanBeli, saranSusut, satuanBeliOtomatis } from "@/lib/satuan";
import { biayaItem, hitungHpp, statusModal, HPP_KOSONG, type ItemHpp } from "@/lib/hpp";
import { kurangiSetelahMasak, type Stok } from "@/lib/stok";

const item = (p: Partial<ItemHpp>): ItemHpp => ({ id: "x", nama: "Ayam", jenis: "bahan", pakai: 700, satuan: "gram", isiBeli: 1000, hargaBeli: 35000, ...p });

describe("satuan", () => {
  it("pilihan & faktor satuan beli", () => {
    expect(pilihanSatuanBeli("gram")).toEqual(["gram", "kg", "ons"]);
    expect(pilihanSatuanBeli("ml")).toEqual(["ml", "liter"]);
    expect(faktorSatuan("gram", "kg")).toBe(1000);
    expect(faktorSatuan("gram", "ons")).toBe(100);
    expect(faktorSatuan("gram", undefined)).toBe(1);
    expect(faktorSatuan("gram", "liter")).toBe(1); // tidak sejenis: diabaikan
    expect(satuanBeliOtomatis("gram", 1000)).toBe("kg");
    expect(satuanBeliOtomatis("ml", 2000)).toBe("liter");
    expect(satuanBeliOtomatis("gram", 250)).toBeUndefined();
  });
  it("konversi hanya antar satuan sejenis", () => {
    expect(konversi(2, "kg", "gram")).toBe(2000);
    expect(konversi(500, "gram", "kg")).toBe(0.5);
    expect(konversi(1.5, "liter", "ml")).toBe(1500);
    expect(konversi(2, "lusin", "butir")).toBe(24);
    expect(konversi(6, "butir", "lusin")).toBe(0.5);
    expect(konversi(3, "Gram", "gram")).toBe(3);
    expect(konversi(100, "gram", "ml")).toBeNull();
    expect(konversi(1, "butir", "gram")).toBeNull();
  });
  it("susut membagi, bukan mengalikan", () => {
    expect(beratKotor(700, 30)).toBeCloseTo(1000);
    expect(beratKotor(100, 0)).toBe(100);
    expect(beratKotor(100, 200)).toBeCloseTo(1000); // dibatasi 90%
    expect(saranSusut("Udang segar")?.persen).toBe(45);
    expect(saranSusut("Ayam")?.persen).toBe(30);
    expect(saranSusut("Ayam fillet")).toBeNull();
    expect(saranSusut("Bawang merah kupas")).toBeNull();
    expect(saranSusut("Gula pasir")).toBeNull();
  });
  it("mendeteksi isi kemasan yang salah ketik", () => {
    expect(isiMencurigakan({ satuan: "gram", isiBeli: 1, hargaBeli: 15000 })).toBe(true);
    expect(isiMencurigakan({ satuan: "gram", isiBeli: 1000, hargaBeli: 15000 })).toBe(false);
    expect(isiMencurigakan({ satuan: "gram", isiBeli: 1000, hargaBeli: 15000, satuanBeli: "kg" })).toBe(false);
    expect(isiMencurigakan({ satuan: "butir", isiBeli: 1, hargaBeli: 15000 })).toBe(false);
    expect(isiTerlaluBesar({ satuan: "gram", isiBeli: 1000 * 1000, satuanBeli: "kg" })).toBe(true);
    expect(isiTerlaluBesar({ satuan: "gram", isiBeli: 5000, satuanBeli: "kg" })).toBe(false);
  });
  it("membaca angka gaya Indonesia", () => {
    expect(bacaAngka("0,5")).toBe(0.5);
    expect(bacaAngka("1.500")).toBe(1500);
    expect(bacaAngka("1.500,25")).toBe(1500.25);
    expect(bacaAngka("2.5")).toBe(2.5);
    expect(bacaAngka("15000")).toBe(15000);
    expect(bacaAngka("")).toBe(0);
    expect(bacaAngka("1,")).toBe(1);
    expect(bacaAngka("abc")).toBeNaN();
  });
});

describe("HPP dengan susut", () => {
  it("biaya bahan memperhitungkan susut", () => {
    expect(biayaItem(item({}))).toBeCloseTo(24500);
    expect(biayaItem(item({ susut: 30 }))).toBeCloseTo(35000);
    expect(biayaItem(item({ jenis: "lain", hargaBeli: 3000, susut: 50 }))).toBe(3000);
  });
  it("hitungan lama tanpa susut tetap sama", () => {
    const d = { ...structuredClone(HPP_KOSONG), items: [item({})], porsi: 10 };
    expect(hitungHpp(d).hpp).toBeCloseTo(2450);
  });
  it("status modal terhadap harga jual", () => {
    expect(statusModal(3000, 10000)?.tingkat).toBe("sehat");
    expect(statusModal(5500, 10000)?.tingkat).toBe("tipis");
    expect(statusModal(7000, 10000)?.tingkat).toBe("bahaya");
    expect(statusModal(0, 10000)).toBeNull();
    expect(statusModal(3000, 0)).toBeNull();
  });
});

describe("stok setelah masak", () => {
  const s = (nama: string, jumlah: number, satuan = "gram"): Stok => ({ id: nama, nama, satuan, jumlah, batas: 0 });
  it("mengonversi kg ↔ gram dan memotong berat kotor", () => {
    const r = kurangiSetelahMasak([s("Ayam", 5, "kg"), s("Minyak goreng", 2, "liter")], [item({ susut: 30 }), item({ nama: "Minyak goreng", pakai: 250, satuan: "ml" })], 2);
    expect(r.perubahan).toEqual([
      { id: "Ayam", nama: "Ayam", dari: 5, jadi: 3, keluar: 2, satuan: "kg" },
      { id: "Minyak goreng", nama: "Minyak goreng", dari: 2, jadi: 1.5, keluar: 0.5, satuan: "liter" },
    ]);
    expect(r.tidakCocok).toEqual([]);
  });
  it("gram vs ml tidak dipaksakan", () => {
    const r = kurangiSetelahMasak([s("Susu", 1, "liter")], [item({ nama: "Susu", pakai: 200, satuan: "gram" })], 1);
    expect(r.perubahan).toEqual([]);
    expect(r.tidakCocok).toEqual(["Susu"]);
  });
});
