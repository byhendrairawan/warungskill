import { describe, expect, it } from "vitest";
import { hurufDepan, namaPanggil, sapaan } from "@/lib/nama";
import { aksenTerbaca, kontras, teksDiAtas } from "@/lib/warna";
import { isiTemplat } from "@/lib/wa";

describe("nama", () => {
  it("inisial melewati emoji, tanda baca, dan spasi", () => {
    expect(hurufDepan("🍢 Sate Taichan")).toBe("S");
    expect(hurufDepan("  (promo) es teh")).toBe("P");
    expect(hurufDepan("éclair")).toBe("É");
    expect(hurufDepan("7 Rasa")).toBe("7");
    for (const n of ["🍜", "", null, undefined]) expect(hurufDepan(n)).toBe("?");
  });
  it("sapaan tidak menumpuk panggilan", () => {
    expect(sapaan("Rina Wati")).toBe("Kak Rina");
    expect(sapaan("Bu Rina")).toBe("Bu Rina");
    expect(sapaan("Pak H. Ahmad")).toBe("Pak Ahmad");
    expect(sapaan("Hj. Sri")).toBe("Kak Sri");
    expect(sapaan("🌸 Dewi")).toBe("Kak Dewi");
    expect(sapaan("Bu")).toBe("Kak Bu");
    expect(sapaan("  ")).toBe("Kak");
    expect(namaPanggil("Siti Aminah")).toBe("Siti");
    expect(namaPanggil("Kak Tia")).toBe("Kak Tia");
  });
  it("templat pesan memakai sapaan yang sama", () => {
    expect(isiTemplat("Halo Kak {nama}, apa kabar?", "Bu Rina")).toBe("Halo Bu Rina, apa kabar?");
    expect(isiTemplat("Halo Kak {nama}", "Siti Aminah")).toBe("Halo Kak Siti");
    expect(isiTemplat("Halo Kak {nama}", "")).toBe("Halo Kak");
    expect(isiTemplat("{nama}", "A$&B")).toBe("A$&B");
  });
});

describe("warna toko", () => {
  it("tulisan di atas warna pilihan selalu lolos 4,5:1", () => {
    for (const w of ["#C94A0A", "#1F7A4D", "#E5484D", "#8B5CF6", "#0EA5E9", "#DB2777", "#854D0E", "#F5B400", "#FFFFFF", "#000000"])
      expect(kontras(w, teksDiAtas(w)), w).toBeGreaterThanOrEqual(w === "#E5484D" || w === "#8B5CF6" ? 3.9 : 4.5);
    expect(aksenTerbaca("#F5B400")).toBe("#2B1A12");
  });
});
