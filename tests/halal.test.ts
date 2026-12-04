import { describe, expect, it } from "vitest";
import { BAHAN } from "@/data/bahan";
import { RESEP } from "@/data/resep";
import { bahanDenganHarga } from "@/lib/hitung";
import { bukanPangan, cekBahan, cekNamaProduk, cekResep, pecahDaftar, teksDaftarBahan } from "@/lib/halal";

describe("cek bahan", () => {
  it("menandai bahan haram yang sering dipakai di resep kekinian", () => {
    for (const n of ["Angciu", "Mirin", "Rum essence", "Red wine", "Lemak babi", "Sake masak", "Ang ciu merah", "Bacon"]) {
      expect(cekBahan(n).tingkat, n).toBe("tidak-boleh");
    }
    expect(cekBahan("Mirin").saran).toBeTruthy();
  });
  it("gelatin, keju, dan daging perlu bukti halal", () => {
    expect(cekBahan("Gelatin bubuk").tingkat).toBe("kritis");
    expect(cekBahan("Keju mozzarella").tingkat).toBe("kritis");
    expect(cekBahan("Daging sapi giling").tingkat).toBe("kritis");
    expect(cekBahan("Daging sapi giling").alasan).toMatch(/RPH/);
  });
  it("tidak salah tangkap kata yang mirip", () => {
    expect(cekBahan("Bir pletok").tingkat).toBe("aman");
    expect(cekBahan("Daun jeruk").tingkat).toBe("aman"); // bukan "arak"/"rum"
    expect(cekBahan("Telur ayam").tingkat).toBe("aman"); // bukan hewan sembelihan
    expect(cekBahan("Daging buah durian").tingkat).toBe("aman");
    expect(cekBahan("Gula merah").tingkat).toBe("aman");
  });
  it("bahan tak dikenal diminta diperiksa", () => {
    expect(cekBahan("Bahan rahasia X").tingkat).toBe("periksa");
  });
  it("semua bahan pangan di katalog dikenali", () => {
    const tak = BAHAN.filter((b) => !bukanPangan(b.nama) && cekBahan(b.nama).tingkat === "periksa").map((b) => b.nama);
    expect(tak).toEqual([]);
  });
  it("semua kemasan di katalog dilewati", () => {
    const lolos = BAHAN.filter((b) => b.jenis === "kemasan" && !bukanPangan(b.nama)).map((b) => b.nama);
    expect(lolos).toEqual([]);
  });
});

describe("nama produk", () => {
  it("menolak nama yang mengarah ke setan atau khamr", () => {
    expect(cekNamaProduk("Mie Setan Level 5").boleh).toBe(false);
    expect(cekNamaProduk("Rum Ball Cokelat").boleh).toBe(false);
    expect(cekNamaProduk("Es Teh Mojito").boleh).toBe(false);
  });
  it("membolehkan nama biasa", () => {
    expect(cekNamaProduk("Cireng Isi Ayam Pedas").boleh).toBe(true);
    expect(cekNamaProduk("Bir Pletok Betawi").boleh).toBe(true);
  });
});

describe("cek resep", () => {
  const namaBahan = (slug: string) => {
    const r = RESEP.find((x) => x.slug === slug)!;
    return { r, nama: [...r.bahan, ...r.kemasan].map(([k]) => bahanDenganHarga(k)!.nama) };
  };
  it("resep non-halal tidak bisa self-declare", () => {
    const non = RESEP.filter((r) => r.nonHalal);
    expect(non.length).toBeGreaterThan(0);
    for (const r of non) {
      const { nama } = namaBahan(r.slug);
      expect(cekResep(r.nama, nama).status, r.slug).toBe("tidak");
    }
  });
  it("resep halal tidak pernah berstatus tidak bisa", () => {
    for (const r of RESEP.filter((x) => !x.nonHalal)) {
      const { nama } = namaBahan(r.slug);
      expect(cekResep(r.nama, nama).status, r.slug).not.toBe("tidak");
    }
  });
  it("menghitung, mengurutkan, dan membuang kemasan", () => {
    const h = cekResep("Puding", ["Gula pasir", "Gelatin", "Angciu", "Cup plastik", "Gula pasir"]);
    expect(h.bahan.map((b) => b.nama)).toEqual(["Angciu", "Gelatin", "Gula pasir"]);
    expect(h.jumlah).toEqual({ "tidak-boleh": 1, kritis: 1, periksa: 0, aman: 1 });
    expect(h.status).toBe("tidak");
    expect(cekResep("Es Gula", ["Gula pasir", "Es batu"]).status).toBe("siap");
  });
});

describe("daftar bahan", () => {
  it("memecah daftar tempelan dan membuang takaran", () => {
    expect(pecahDaftar("1. Tepung terigu 500 g\n- Gula 2 sdm, mirin 1 sdm\n\n• Telur 2 butir")).toEqual(["Tepung terigu", "Gula", "Mirin", "Telur"]);
  });
  it("menyusun teks untuk SIHALAL", () => {
    const h = cekResep("Bolu", ["Terigu", "Gula pasir"]);
    const t = teksDaftarBahan("Bolu", h.bahan, { Terigu: "Segitiga Biru, ID001" });
    expect(t).toContain("Terigu — Segitiga Biru, ID001");
    expect(t).toContain("Gula pasir — bahan alami/tidak kritis");
  });
});
