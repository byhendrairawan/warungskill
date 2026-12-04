import { describe, expect, it } from "vitest";
import { cekQris, crc16, nomorPesanan, parseTlv, qrisDenganNominal } from "@/lib/qris";

// QRIS statis contoh (data rekaan) dengan CRC yang benar
const t = (id: string, v: string) => id + String(v.length).padStart(2, "0") + v;
const badan =
  t("00", "01") + t("01", "11") +
  t("26", t("00", "ID.CO.QRIS.WWW") + t("01", "936009990000012345") + t("02", "ID1024123456789") + t("03", "UMI")) +
  t("51", t("00", "ID.CO.QRIS.WWW") + t("02", "ID1024123456789") + t("03", "UMI")) +
  t("52", "5814") + t("53", "360") + t("58", "ID") + t("59", "DAPUR BU SRI") + t("60", "SLEMAN") + t("61", "55281") + "6304";
const STATIS = badan + crc16(badan);

describe("CRC16", () => {
  it("cocok dengan nilai baku CRC-16/CCITT-FALSE", () => {
    expect(crc16("123456789")).toBe("29B1");
  });
});

describe("cek QRIS", () => {
  it("menerima QRIS statis yang sah", () => {
    expect(cekQris(STATIS)).toEqual({ valid: true, merchant: "DAPUR BU SRI", kota: "SLEMAN", dinamis: false });
  });
  it("menolak QR yang diubah atau bukan QRIS", () => {
    expect(cekQris(STATIS.replace("SRI", "SRU")).valid).toBe(false);
    expect(cekQris("https://wa.me/628123").valid).toBe(false);
    expect(cekQris(STATIS.slice(0, 40)).valid).toBe(false);
  });
});

describe("QRIS bernominal", () => {
  const dyn = qrisDenganNominal(STATIS, 27500);
  const d = parseTlv(dyn)!;
  it("menandai dinamis, menambah nominal sebelum kode negara, dan CRC sah", () => {
    expect(d.find((x) => x.id === "01")!.nilai).toBe("12");
    expect(d.find((x) => x.id === "54")!.nilai).toBe("27500");
    const ids = d.map((x) => x.id);
    expect(ids.indexOf("54")).toBe(ids.indexOf("53") + 1);
    expect(ids.at(-1)).toBe("63");
    expect(cekQris(dyn)).toMatchObject({ valid: true, dinamis: true });
  });
  it("mengganti nominal lama, bukan menambah", () => {
    const dua = qrisDenganNominal(dyn, 10000);
    expect(parseTlv(dua)!.filter((x) => x.id === "54").map((x) => x.nilai)).toEqual(["10000"]);
  });
  it("menolak nominal tidak wajar", () => {
    expect(() => qrisDenganNominal(STATIS, 0)).toThrow();
    expect(() => qrisDenganNominal("abc", 1000)).toThrow();
  });
});

describe("nomor pesanan", () => {
  it("format pendek & mudah dibaca", () => {
    expect(nomorPesanan(new Date(2026, 11, 4), 0.5)).toMatch(/^WS-0412-[0-9A-Z]{3}$/);
  });
});
