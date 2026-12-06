import { describe, expect, it } from "vitest";
import { bacaPembelian, cacheMasihBerlaku, MASA_OFFLINE_MS, namaPerangkat, normalEmail, normalWa, pesanAktivasi } from "@/lib/lisensi";
import { kekuatanSandi } from "@/lib/sandi";

describe("normalisasi", () => {
  it("email", () => {
    expect(normalEmail("  Bu.Sri@Gmail.COM ")).toBe("bu.sri@gmail.com");
    expect(normalEmail("bukan email")).toBeNull();
    expect(normalEmail("a@b")).toBeNull();
    expect(normalEmail(undefined)).toBeNull();
  });
  it("nomor WA", () => {
    expect(normalWa("0812-3456-789")).toBe("628123456789");
    expect(normalWa("+62 812 3456 789")).toBe("628123456789");
    expect(normalWa("8123456789")).toBe("628123456789");
    expect(normalWa("123")).toBeNull();
  });
});

describe("bacaPembelian (webhook)", () => {
  it("format datar ala Midtrans", () => {
    const d = bacaPembelian({ order_id: "WS-001", transaction_status: "settlement", customer_details: { email: "A@B.co", first_name: "Rina", phone: "0812345678" } });
    expect(d).toMatchObject({ email: "a@b.co", orderId: "WS-001", lunas: true, wa: "62812345678", nama: "Rina" });
  });
  it("format bersarang (data.customer)", () => {
    const d = bacaPembelian({ event: "order.paid", data: { id: 991, status: "paid", customer: { name: "Bu Sri", email: "sri@mail.com", phone: "6281234567890" } } });
    expect(d.lunas).toBe(true);
    expect(d.email).toBe("sri@mail.com");
    expect(d.orderId).toBe("991");
  });
  it("belum lunas tidak dianggap lunas", () => {
    expect(bacaPembelian({ status: "pending", email: "a@b.co" }).lunas).toBe(false);
    expect(bacaPembelian({ status: "expired", email: "a@b.co" }).lunas).toBe(false);
    expect(bacaPembelian({ email: "a@b.co" }).lunas).toBe(false);
  });
  it("status huruf besar tetap terbaca", () => {
    expect(bacaPembelian({ payment_status: "PAID", buyer_email: "x@y.id" }).lunas).toBe(true);
  });
});

describe("cache offline", () => {
  const t = 1_000_000_000_000;
  it("berlaku 14 hari hanya untuk status aktif", () => {
    expect(cacheMasihBerlaku({ status: "aktif", waktu: t - 1000 }, t)).toBe(true);
    expect(cacheMasihBerlaku({ status: "aktif", waktu: t - MASA_OFFLINE_MS - 1 }, t)).toBe(false);
    expect(cacheMasihBerlaku({ status: "dicabut", waktu: t }, t)).toBe(false);
    expect(cacheMasihBerlaku(null, t)).toBe(false);
  });
  it("waktu di masa depan (jam HP dimundurkan) ditolak", () => {
    expect(cacheMasihBerlaku({ status: "aktif", waktu: t + 3_600_000 }, t)).toBe(false);
  });
});

describe("lain-lain", () => {
  it("nama perangkat", () => {
    expect(namaPerangkat("Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36")).toBe("HP Android · Chrome");
    expect(namaPerangkat("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36 Edg/130.0")).toBe("Windows · Edge");
    expect(namaPerangkat("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1")).toBe("iPhone · Safari");
  });
  it("kekuatan sandi", () => {
    expect(kekuatanSandi("abc").galat).toBeTruthy();
    expect(kekuatanSandi("12345678").galat).toBeTruthy();
    expect(kekuatanSandi("abcdefgh").galat).toBeTruthy();
    expect(kekuatanSandi("warung2026").galat).toBeNull();
  });
  it("pesan aktivasi memuat link & nama depan", () => {
    const p = pesanAktivasi("Rina Wati", "https://x.id/l");
    expect(p).toContain("Halo Rina,");
    expect(p).toContain("https://x.id/l");
  });
});
