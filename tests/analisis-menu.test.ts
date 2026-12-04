import { describe, expect, it } from "vitest";
import { analisisMenu, rentangHari } from "@/lib/analisis-menu";
import type { Penjualan } from "@/lib/menu";

let i = 0;
const j = (menu: string, jumlah: number, harga: number, modal: number, tanggal = "2026-12-01"): Penjualan => ({ id: String(i++), menu_id: menu, nama_menu: menu, tanggal, jumlah, harga, modal });

describe("analisis menu", () => {
  // Rata-rata porsi = 50, batas laris = 35. Rata untung/porsi ditimbang qty.
  const data = [
    j("Risol", 80, 5000, 2000), // laris, untung 3000
    j("Cireng", 70, 2000, 1500), // laris, untung 500
    j("Brownies", 20, 15000, 6000), // kurang laris, untung 9000
    j("Pisang", 30, 3000, 2500), // kurang laris, untung 500
  ];
  const h = analisisMenu(data);
  const k = Object.fromEntries(h.menu.map((m) => [m.nama, m]));

  it("mengelompokkan menu ke 4 kotak", () => {
    expect(k.Risol.kelompok).toBe("andalan");
    expect(k.Cireng.kelompok).toBe("laris-tipis");
    expect(k.Brownies.kelompok).toBe("potensial");
    expect(k.Pisang.kelompok).toBe("beban");
    expect(h.menu.map((m) => m.nama)).toEqual(["Risol", "Cireng", "Brownies", "Pisang"]);
  });
  it("menghitung ringkasan", () => {
    expect(h.totalQty).toBe(200);
    expect(h.totalUntung).toBe(80 * 3000 + 70 * 500 + 20 * 9000 + 30 * 500);
    expect(h.cukup).toBe(true);
    expect(k.Risol.porsiPersen).toBe(40);
    expect(k.Risol.margin).toBe(60);
  });
  it("menyarankan kenaikan harga yang wajar untuk menu laris tipis", () => {
    const naik = k.Cireng.saran[0];
    expect(naik).toMatch(/naikkan harga Rp500 \(jadi Rp2\.500\)/); // dibatasi 15% harga, minimal Rp500
  });
  it("menggabungkan catatan per menu dan memakai harga rata-rata", () => {
    const g = analisisMenu([j("Es Teh", 10, 3000, 1000, "2026-12-01"), j("Es Teh", 10, 4000, 1000, "2026-12-02"), j("Kopi", 5, 5000, 2000)]);
    const teh = g.menu.find((m) => m.nama === "Es Teh")!;
    expect(teh.qty).toBe(20);
    expect(teh.hargaRata).toBe(3500);
    expect(g.cukup).toBe(true);
  });
  it("memberi peringatan rugi & modal kosong", () => {
    const g = analisisMenu([j("A", 10, 3000, 4000), j("B", 10, 3000, 0)]);
    expect(g.menu.find((m) => m.nama === "A")!.saran[0]).toMatch(/^Rugi Rp1\.000/);
    expect(g.menu.find((m) => m.nama === "B")!.saran[0]).toMatch(/Modal menu ini masih 0/);
  });
  it("data sedikit ditandai belum cukup", () => {
    expect(analisisMenu([j("A", 5, 1000, 500)]).cukup).toBe(false);
    expect(analisisMenu([]).menu).toEqual([]);
    expect(analisisMenu([j("A", 10, 1000, 0), j("B", 10, 1000, 0)]).modalKosong).toBe(true);
  });
});

describe("rentang hari", () => {
  it("30 hari terakhir termasuk hari ini", () => {
    expect(rentangHari(30, new Date(2026, 11, 4))).toEqual({ awal: "2026-11-05", akhir: "2026-12-04" });
  });
});
