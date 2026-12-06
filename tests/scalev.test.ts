import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { bacaEventScalev, sudahDibayar, tandaTanganScalevSah, varianApp } from "@/lib/scalev";

const RAHASIA = "rahasia-uji-123";
const tanda = (s: string) => createHmac("sha256", RAHASIA).update(s).digest("base64");

const orderCreated = {
  event: "order.created",
  unique_id: "event_A1",
  timestamp: "2026-12-06T10:00:00Z",
  data: {
    id: "01948092-9b80-7f91-b23d-1a8686278331",
    order_id: "261206ABCDEF",
    payment_status: "unpaid",
    customer: { name: "Rina Wati", email: "Rina@Gmail.com", phone: "0812345678" },
    destination_address: { name: "Rina", phone: "628112345678", email: "lain@contoh.id" },
    orderlines: [{ quantity: 1, variant_unique_id: "variant_APP1", product_name: "WarungSkill" }],
  },
};

describe("tanda tangan Scalev", () => {
  const body = JSON.stringify(orderCreated);
  it("sah bila HMAC cocok", () => expect(tandaTanganScalevSah(body, tanda(body), RAHASIA)).toBe(true));
  it("ditolak bila body diubah", () => expect(tandaTanganScalevSah(body + " ", tanda(body), RAHASIA)).toBe(false));
  it("ditolak tanpa rahasia / tanda", () => {
    expect(tandaTanganScalevSah(body, tanda(body), undefined)).toBe(false);
    expect(tandaTanganScalevSah(body, null, RAHASIA)).toBe(false);
    expect(tandaTanganScalevSah(body, "bukan-base64!!", RAHASIA)).toBe(false);
  });
});

describe("bacaEventScalev", () => {
  it("order.created: email pelanggan diutamakan, varian terbaca", () => {
    const e = bacaEventScalev(orderCreated);
    expect(e).toMatchObject({ event: "order.created", eventId: "event_A1", pesananId: orderCreated.data.id, nomorOrder: "261206ABCDEF", email: "rina@gmail.com", nama: "Rina Wati", wa: "62812345678", varian: ["variant_APP1"] });
  });
  it("payment.received tanpa orderlines", () => {
    const e = bacaEventScalev({ event: "payment.received", unique_id: "event_B", data: { id: "x", payment_status: "settled", customer: { email: "a@b.co" } } });
    expect(e.varian).toEqual([]);
    expect(sudahDibayar(e.statusBayar)).toBe(true);
  });
  it("status lain bukan lunas", () => {
    expect(sudahDibayar("unpaid")).toBe(false);
    expect(sudahDibayar("conflict")).toBe(false);
    expect(sudahDibayar(null)).toBe(false);
  });
  it("body rusak tidak membuat galat", () => {
    expect(bacaEventScalev(null).event).toBe("");
    expect(bacaEventScalev({ data: { orderlines: "x" } }).varian).toEqual([]);
  });
});

it("varianApp dari env", () => {
  expect([...varianApp(" variant_A , variant_B,,")]).toEqual(["variant_A", "variant_B"]);
  expect(varianApp(undefined).size).toBe(0);
});
