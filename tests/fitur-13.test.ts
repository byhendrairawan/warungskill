import { describe, expect, it } from "vitest";
import type { ResepKartu } from "@/data/kategori";
import { BAHAN } from "@/data/bahan";
import { DAFTAR_KARTU } from "@/data/katalog";
import { KELAS } from "@/data/materi";
import { TOPIK_VIDEO, videoUntukResep } from "@/data/video-singkat";
import { IZIN, SEMUA_LANGKAH_IZIN } from "@/data/izin";
import { isiTemplat, linkWa, nomorWa } from "@/lib/wa";
import { kelompokPesanan, rekapMasak, totalPiutang, sisaBayar, statusBayar, tambahHari, teksPengingat, totalItem, type Pesanan } from "@/lib/pesanan";
import { kurangiSetelahMasak, levelStok, urutStok, type Stok } from "@/lib/stok";
import { hitungTarget } from "@/lib/target";
import { bulatTakaran, cariDariBahan, faktorSkala } from "@/lib/resep-alat";
import { ideDariModal } from "@/lib/ide-usaha";
import { faktorWilayah, gabungHarga, tebakWilayah } from "@/lib/wilayah";
import { bacaStruk, cocokkanBahan, cocokkanStruk } from "@/lib/struk";
import { barisJualan, gabungTambah } from "@/lib/antrean";
import { kodeSah, ringkasReferral, KOMISI_PER_TEMAN } from "@/lib/referral";
import { jadwalAktif, jadwalCatatHarian, jatuhTempo } from "@/lib/pengingat";
import type { ItemHpp } from "@/lib/hpp";

describe("wa", () => {
  it("menormalkan nomor ke format 62", () => {
    expect(nomorWa("0812-3456-7890")).toBe("6281234567890");
    expect(nomorWa("+62 812 3456 7890")).toBe("6281234567890");
    expect(nomorWa("81234567890")).toBe("6281234567890");
    expect(nomorWa("123")).toBe("");
    expect(linkWa("", "hai")).toBe("https://wa.me/?text=hai");
  });
  it("mengisi {nama} dengan nama depan", () => {
    expect(isiTemplat("Halo {nama}!", "Siti Aminah")).toBe("Halo Siti!");
    expect(isiTemplat("Halo {NAMA}", " ")).toBe("Halo Kak");
  });
});

const po = (p: Partial<Pesanan>): Pesanan => ({ id: "1", pelanggan_id: null, nama: "Budi Santoso", wa: "0812", ambil_tgl: "2026-12-06", ambil_jam: "10:00", items: [], total: 0, dibayar: 0, status: "baru", catatan: null, dicatat: false, ...p });

describe("pesanan", () => {
  it("status bayar & sisa", () => {
    expect(statusBayar({ total: 50000, dibayar: 0 })).toBe("belum");
    expect(statusBayar({ total: 50000, dibayar: 20000 })).toBe("dp");
    expect(statusBayar({ total: 50000, dibayar: 50000 })).toBe("lunas");
    expect(sisaBayar({ total: 50000, dibayar: 60000 })).toBe(0);
    expect(totalItem([{ menu_id: null, nama: "a", jumlah: 3, harga: 5000, modal: 2000 }, { menu_id: null, nama: "b", jumlah: -1, harga: 9000, modal: 0 }])).toBe(15000);
  });
  it("mengelompokkan menurut tanggal ambil", () => {
    expect(tambahHari("2026-12-31", 1)).toBe("2027-01-01");
    expect(kelompokPesanan({ ambil_tgl: "2026-12-04", status: "baru" }, "2026-12-05")).toBe("terlambat");
    expect(kelompokPesanan({ ambil_tgl: "2026-12-05", status: "baru" }, "2026-12-05")).toBe("hari-ini");
    expect(kelompokPesanan({ ambil_tgl: "2026-12-06", status: "baru" }, "2026-12-05")).toBe("besok");
    expect(kelompokPesanan({ ambil_tgl: "2026-12-09", status: "baru" }, "2026-12-05")).toBe("nanti");
    expect(kelompokPesanan({ ambil_tgl: "2026-12-09", status: "selesai" }, "2026-12-05")).toBe("selesai");
    expect(kelompokPesanan({ ambil_tgl: "2026-12-05", status: "selesai", total: 150000, dibayar: 50000 }, "2026-12-05")).toBe("belum-lunas");
    expect(kelompokPesanan({ ambil_tgl: "2026-12-05", status: "selesai", total: 150000, dibayar: 150000 }, "2026-12-05")).toBe("selesai");
    expect(kelompokPesanan({ ambil_tgl: "2026-12-05", status: "batal", total: 150000, dibayar: 0 }, "2026-12-05")).toBe("selesai");
  });
  it("piutang menghitung pesanan aktif dan selesai yang belum lunas, bukan yang batal", () => {
    expect(totalPiutang([
      { status: "baru", total: 100000, dibayar: 50000 },
      { status: "selesai", total: 150000, dibayar: 0 },
      { status: "selesai", total: 80000, dibayar: 80000 },
      { status: "batal", total: 90000, dibayar: 0 },
    ])).toBe(200000);
  });
  it("rekap masak menjumlahkan menu sama dan mengabaikan pesanan batal / tanggal lain", () => {
    const d = [
      po({ items: [{ menu_id: "m1", nama: "Risol Mayo", jumlah: 10, harga: 5000, modal: 2000 }] }),
      po({ id: "2", items: [{ menu_id: "m1", nama: "risol mayo ", jumlah: 5, harga: 5000, modal: 2000 }, { menu_id: null, nama: "Kue Sus", jumlah: 20, harga: 3000, modal: 1000 }] }),
      po({ id: "3", status: "batal", items: [{ menu_id: "m1", nama: "Risol Mayo", jumlah: 99, harga: 1, modal: 0 }] }),
      po({ id: "4", ambil_tgl: "2026-12-07", items: [{ menu_id: "m1", nama: "Risol Mayo", jumlah: 99, harga: 1, modal: 0 }] }),
    ];
    expect(rekapMasak(d, "2026-12-06")).toEqual([
      { nama: "Kue Sus", jumlah: 20, pesanan: 1 },
      { nama: "Risol Mayo", jumlah: 15, pesanan: 2 },
    ]);
  });
  it("pesan pengingat menyebut sisa bayar", () => {
    const t = teksPengingat(po({ total: 30000, dibayar: 10000, items: [{ menu_id: null, nama: "Bolu", jumlah: 1, harga: 30000, modal: 0 }] }), "Dapur Sari");
    expect(t).toContain("Kak Budi");
    expect(t).toContain("Dapur Sari");
    expect(t).toContain("Rp20.000");
  });
});

describe("stok", () => {
  const s = (nama: string, jumlah: number, batas: number, satuan = "gram"): Stok => ({ id: nama, nama, satuan, jumlah, batas });
  it("level & urutan", () => {
    expect(levelStok({ jumlah: 0, batas: 10 })).toBe("habis");
    expect(levelStok({ jumlah: 10, batas: 10 })).toBe("menipis");
    expect(levelStok({ jumlah: 11, batas: 10 })).toBe("aman");
    expect(levelStok({ jumlah: 5, batas: 0 })).toBe("aman");
    expect(urutStok([s("b", 50, 10), s("a", 5, 10), s("c", 0, 1)]).map((x) => x.nama)).toEqual(["c", "a", "b"]);
  });
  it("mengurangi stok setelah masak hanya untuk nama & satuan yang cocok", () => {
    const item = (nama: string, pakai: number, satuan = "gram", jenis: ItemHpp["jenis"] = "bahan"): ItemHpp => ({ id: nama, nama, jenis, pakai, satuan, isiBeli: 1000, hargaBeli: 1 });
    const r = kurangiSetelahMasak([s("Tepung terigu serbaguna", 2000, 500), s("Telur ayam", 10, 4, "butir")], [item("tepung terigu serbaguna", 500), item("Telur ayam", 3, "gram"), item("Gula", 100), item("Gas", 1, "", "lain")], 3);
    expect(r.perubahan).toEqual([{ id: "Tepung terigu serbaguna", nama: "Tepung terigu serbaguna", dari: 2000, jadi: 500, satuan: "gram" }]);
    expect(r.tidakCocok).toEqual(["Telur ayam", "Gula"]);
    expect(kurangiSetelahMasak([s("Gula", 100, 0)], [item("Gula", 80)], 2).perubahan[0].jadi).toBe(0);
  });
});

describe("target harian", () => {
  it("menghitung porsi dari target untung + biaya tetap", () => {
    const h = hitungTarget(200000, [{ nama: "Risol", harga: 5000, modal: 2500 }], 520000, 26);
    expect(h.biayaHarian).toBe(20000);
    expect(h.porsi).toBe(88); // 220.000 / 2.500
    expect(h.omzet).toBe(440000);
  });
  it("membagi porsi menurut bobot dan tetap mencapai target", () => {
    const h = hitungTarget(100000, [{ nama: "A", harga: 10000, modal: 6000, porsi: 3 }, { nama: "B", harga: 5000, modal: 4000, porsi: 1 }]);
    const untung = h.perMenu.reduce((s, x) => s + x.untung, 0);
    expect(untung).toBeGreaterThanOrEqual(100000);
    expect(h.perMenu[0].porsi).toBeGreaterThan(h.perMenu[1].porsi);
  });
  it("menandai mustahil bila semua menu rugi", () => {
    expect(hitungTarget(50000, [{ nama: "A", harga: 1000, modal: 2000 }]).mustahil).toBe(true);
  });
});

describe("resep: skala & cari dari bahan", () => {
  it("faktor skala & pembulatan takaran", () => {
    expect(faktorSkala(20, 50)).toBe(2.5);
    expect(faktorSkala(20, 0)).toBe(0.05);
    expect(bulatTakaran(3.3)).toBe(3.5);
    expect(bulatTakaran(47.4)).toBe(47);
    expect(bulatTakaran(1252)).toBe(1250);
  });
  it("mengurutkan resep yang bahannya paling lengkap", () => {
    const r = (slug: string, bahan: string[]) => ({ slug, nama: slug, bahan: bahan.map((k) => [k, 100]) }) as unknown as ResepKartu;
    const h = cariDariBahan([r("a", ["terigu", "telur", "garam"]), r("b", ["terigu", "keju", "susu"]), r("c", ["keju"])], new Set(["terigu", "telur"]));
    expect(h.map((x) => x.r.slug)).toEqual(["a"]);
    expect(h[0].skor).toBe(1);
    expect(cariDariBahan(DAFTAR_KARTU, new Set(["terigu", "telur", "margarin", "susu-cair"])).length).toBeGreaterThan(0);
  });
});

describe("ide usaha dari modal", () => {
  it("hanya menyarankan resep yang modal mulainya muat", () => {
    const ide = ideDariModal(DAFTAR_KARTU, { modal: 300000, punyaAlat: new Set(["kompor", "wajan", "panci", "baskom", "spatula"]) });
    expect(ide.length).toBeGreaterThan(0);
    for (const x of ide) {
      expect(x.modalMulai).toBeLessThanOrEqual(300000);
      expect(x.untungHarian).toBeGreaterThan(0);
    }
    expect(ideDariModal(DAFTAR_KARTU, { modal: 1000, punyaAlat: new Set() })).toEqual([]);
  });
  it("bisa menyaring menu non-halal", () => {
    const ide = ideDariModal(DAFTAR_KARTU, { modal: 5_000_000, punyaAlat: new Set(), tanpaNonHalal: true }, undefined, 500);
    expect(ide.some((x) => x.r.nonHalal)).toBe(false);
  });
});

describe("harga per wilayah", () => {
  it("menebak wilayah dari kota", () => {
    expect(tebakWilayah("Kota Makassar")).toBe("sulawesi");
    expect(tebakWilayah("Jayapura")).toBe("papua");
    expect(tebakWilayah("Bekasi")).toBe("jawa");
    expect(tebakWilayah("")).toBeNull();
  });
  it("harga isian pengguna selalu menang atas faktor wilayah", () => {
    const g = gabungHarga(faktorWilayah("papua"), { terigu: { isiBeli: 1000, hargaBeli: 99999 } });
    expect(g.terigu.hargaBeli).toBe(99999);
    const gula = BAHAN.find((b) => b.key === "gula-pasir")!;
    expect(g["gula-pasir"].hargaBeli).toBe(Math.round((gula.hargaBeli * 1.3) / 100) * 100);
    expect(gabungHarga(1, {})).toEqual({});
  });
});

describe("struk belanja", () => {
  const teks = `TOKO MAKMUR JAYA\n12/12/2026\nSegitiga Biru 1kg 14.500\n2 x Telur 1/4 kg 8.000\nMinyak Goreng Sunco 2L Rp 38.000\nTOTAL 60.500\nTUNAI 100.000`;
  it("membaca baris barang & mengabaikan total/tunai", () => {
    const b = bacaStruk(teks);
    expect(b.length).toBe(3);
    expect(b[0]).toMatchObject({ harga: 14500, isi: 1000, satuan: "gram" });
    expect(b[1]).toMatchObject({ qty: 2, harga: 4000 });
    expect(b[2]).toMatchObject({ harga: 38000, isi: 2000, satuan: "ml" });
  });
  it("mencocokkan ke katalog & menyesuaikan ke ukuran kemasan katalog", () => {
    const c = cocokkanStruk(teks, BAHAN);
    expect(c[0].bahan?.key).toBe("terigu");
    expect(c[0].hargaPerKemasan).toBe(14500);
    expect(c[2].bahan?.key).toBe("minyak");
    expect(c[2].hargaPerKemasan).toBe(19000); // 38.000 untuk 2 L → 19.000 per 1 L
    expect(cocokkanBahan("Bawang putih kating", BAHAN)?.key).toBe("bawang-putih");
    expect(cocokkanBahan("Pulsa listrik", BAHAN)).toBeNull();
  });
});

describe("antrean offline", () => {
  it("membentuk baris penjualan hanya untuk menu yang terjual", () => {
    const rows = barisJualan("2026-12-05", { a: 3, b: 0 }, [{ id: "a", nama: "A", harga: 5000, modal: 2000 }, { id: "b", nama: "B", harga: 1, modal: 1 }]);
    expect(rows).toEqual([{ menu_id: "a", nama_menu: "A", tanggal: "2026-12-05", jumlah: 3, harga: 5000, modal: 2000 }]);
  });
  it("menjumlahkan tambahan porsi untuk tanggal yang sama", () => {
    const a = gabungTambah(undefined, "2026-12-05", { x: 2 }, [{ id: "x", nama: "X", harga: 1, modal: 0 }]);
    const b = gabungTambah(a, "2026-12-05", { x: 3, y: -1 }, [{ id: "y", nama: "Y", harga: 2, modal: 0 }]);
    expect(b.tambah).toEqual({ x: 5, y: -1 });
    expect(b.menu.map((m) => m.id)).toEqual(["x", "y"]);
  });
});

describe("referral", () => {
  it("validasi kode & ringkasan komisi", () => {
    expect(kodeSah("ab12cd3")).toBe(true);
    expect(kodeSah("AB12CD3")).toBe(false);
    expect(kodeSah("x';--")).toBe(false);
    const r = ringkasReferral([
      { status: "daftar", komisi: 0, created_at: "" },
      { status: "beli", komisi: 0, created_at: "" },
      { status: "dibayar", komisi: 45000, created_at: "" },
    ]);
    expect(r).toEqual({ daftar: 3, beli: 2, komisi: KOMISI_PER_TEMAN + 45000, dibayar: 45000 });
  });
});

describe("pengingat", () => {
  it("hanya mengirim jadwal yang jatuh tempo, belum terkirim, dan belum basi", () => {
    const now = 1_000_000_000_000;
    const j = (id: string, w: number) => ({ id, waktu: w, judul: "", isi: "", url: "/" });
    const due = jatuhTempo([j("a", now - 1000), j("b", now + 1000), j("c", now - 1000), j("d", now - 48 * 3600_000)], { c: 1 }, now);
    expect(due.map((x) => x.id)).toEqual(["a"]);
  });
  it("jadwal harian & setelan mati", () => {
    const d = new Date(2026, 11, 5, 9, 0);
    const j = jadwalCatatHarian("20:30", d);
    expect(new Date(j.waktu).getHours()).toBe(20);
    expect(j.id).toBe("catat-2026-12-5");
    expect(jadwalAktif([j], { aktif: false, jamCatat: "20:00", po: true })).toEqual([]);
    expect(jadwalAktif([{ ...j, id: "po-1" }], { aktif: true, jamCatat: "20:00", po: false }, d).some((x) => x.id === "po-1")).toBe(false);
  });
});

describe("data kelas video & izin", () => {
  it("semua video singkat merujuk materi kelas yang ada", () => {
    const ada = new Set(KELAS.flatMap((k) => k.bagian.flatMap((b) => b.isi.map((m) => `${k.slug}/${m.id}`))));
    for (const t of TOPIK_VIDEO) {
      expect(t.video.length).toBeGreaterThan(0);
      for (const v of t.video) expect(ada.has(`${v.kelas}/${v.id}`)).toBe(true);
    }
    expect(videoUntukResep("Pentol Mercon Pedas")?.topik.k).toBe("pentol");
    expect(videoUntukResep("Pentol Mercon Pedas")?.video[0].judul).toContain("Mercon");
    expect(videoUntukResep("Es teh manis")).toBeNull();
  });
  it("kunci langkah izin unik", () => {
    expect(new Set(SEMUA_LANGKAH_IZIN).size).toBe(SEMUA_LANGKAH_IZIN.length);
    expect(IZIN.map((i) => i.k)).toEqual(["nib", "pirt", "halal"]);
  });
});
