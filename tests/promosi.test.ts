import { describe, expect, it } from "vitest";
import { FOTO_AWAL, TUJUAN, angkaRupiah, buatCaption, cekDesain, hitungPaket, kalimat, linkWA, nomorWA, persenDiskon, pesanPesan, tampilWA, tanggalNanti, tanggalPendek, ukuranMuat, type Desain } from "@/lib/promosi";

const dasar = (x: Partial<Desain> = {}): Desain => ({
  tujuan: "andalan", usaha: "Dapur Bu Sri", wa: "081234567890", ig: "dapurbusri", lokasi: "Cibubur, Bekasi", logo: null,
  judul: "Risol Mayo", sub: "Fresh", badge: "Best seller", ajakan: "Pesan via WA",
  item: [{ nama: "Risol Mayo", harga: 5000, foto: "/a.webp", emoji: "🌯" }], hargaNormal: 6000, hargaPaket: 0,
  poTutup: "2026-12-12", poAmbil: "2026-12-14", kuota: "50 porsi", testimoni: "", pemberi: "",
  infoJenis: "buka", infoTanggal: "", jam: "", foto: FOTO_AWAL, qr: false, ...x,
});

describe("promosi", () => {
  it("setiap tujuan punya template dan kalimat terisi nama menu", () => {
    for (const t of TUJUAN) {
      expect(t.template.length).toBeGreaterThan(0);
      const k = kalimat(t.k, 0, "Risol Mayo", "Dapur Bu Sri");
      expect(k.judul).not.toMatch(/\{|\}/);
      expect(k.ajakan.length).toBeGreaterThan(3);
    }
    expect(kalimat("andalan", 0, "Risol Mayo", "").judul).toBe("Risol Mayo");
    expect(kalimat("andalan", 5, "X", "").judul).toBe(kalimat("andalan", 1, "X", "").judul); // berputar
    expect(kalimat("info", 0, "", "", "libur").judul).toBe("Libur Sebentar");
  });

  it("angka rupiah & diskon", () => {
    expect(angkaRupiah("Rp12.500")).toBe(12500);
    expect(angkaRupiah("12,5rb")).toBe(12500);
    expect(angkaRupiah("abc")).toBe(0);
    expect(persenDiskon(10000, 7500)).toBe(25);
    expect(persenDiskon(6000, 5000)).toBe(16); // dibulatkan ke bawah, tidak dilebihkan
    expect(persenDiskon(5000, 6000)).toBe(0);
    expect(hitungPaket([{ nama: "a", harga: 5000, foto: null, emoji: "" }, { nama: "b", harga: 10000, foto: null, emoji: "" }], 12000)).toEqual({ total: 15000, hemat: 3000 });
    expect(hitungPaket([{ nama: "a", harga: 5000, foto: null, emoji: "" }], 8000).hemat).toBe(0);
  });

  it("nomor & tautan WA", () => {
    expect(nomorWA("0812-3456-7890")).toBe("6281234567890");
    expect(nomorWA("+62 812 3456 7890")).toBe("6281234567890");
    expect(nomorWA("12")).toBe("");
    expect(tampilWA("6281234567890")).toBe("0812-3456-7890");
    expect(linkWA("0812345678", "Halo kak")).toBe("https://wa.me/62812345678?text=Halo%20kak");
    expect(linkWA("", "x")).toBe("");
    expect(pesanPesan(dasar({ tujuan: "po" }))).toBe("Halo Dapur Bu Sri, saya mau ikut PO Risol Mayo");
  });

  it("tanggal", () => {
    expect(tanggalPendek("2026-12-12")).toBe("Sabtu, 12 Des");
    expect(tanggalPendek("2026-02-31")).toBe("");
    expect(tanggalPendek("")).toBe("");
    expect(tanggalNanti(1, new Date(2026, 11, 31))).toBe("2027-01-01");
  });

  it("ukuran huruf mengecil untuk teks panjang, ada batas bawah", () => {
    expect(ukuranMuat("Pendek", 100, 14)).toBe(100);
    expect(ukuranMuat("x".repeat(28), 100, 14)).toBe(71);
    expect(ukuranMuat("x".repeat(500), 100, 14)).toBe(55);
  });

  it("caption sesuai tujuan dan memuat cara pesan + hashtag", () => {
    const c = buatCaption(dasar());
    expect(c).toContain("wa.me/6281234567890");
    expect(c).toContain("#risolMayo");
    expect(c).toContain("#kulinerBekasi");
    expect(c).toContain("📍 Cibubur, Bekasi");
    const po = buatCaption(dasar({ tujuan: "po" }));
    expect(po).toContain("PO ditutup: Sabtu, 12 Des");
    expect(po).toContain("#openPO");
    const promo = buatCaption(dasar({ tujuan: "promo", hargaNormal: 10000 }));
    expect(promo).toContain("HEMAT 50%");
    const paket = buatCaption(dasar({ tujuan: "paket", hargaPaket: 12000, item: [{ nama: "A", harga: 5000, foto: null, emoji: "" }, { nama: "B", harga: 10000, foto: null, emoji: "" }] }));
    expect(paket).toContain("hemat Rp3.000");
    expect(c).not.toMatch(/\n{3,}/);
  });

  it("cek desain mengingatkan yang terlupa", () => {
    expect(cekDesain(dasar())).toEqual([]);
    expect(cekDesain(dasar({ wa: "", ig: "" })).join()).toMatch(/WA atau IG/);
    expect(cekDesain(dasar({ tujuan: "promo", hargaNormal: 4000 })).join()).toMatch(/Harga normal/);
    expect(cekDesain(dasar({ tujuan: "po", poTutup: "" })).join()).toMatch(/PO ditutup/);
    expect(cekDesain(dasar({ tujuan: "testimoni" })).join()).toMatch(/ulasan asli/);
  });
});
