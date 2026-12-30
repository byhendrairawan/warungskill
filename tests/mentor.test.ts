import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SEMUA_ALAT } from "@/data/alat";
import { SEMUA_TUGAS, TAHAP } from "@/data/jalur-mentor";
import { KELAS } from "@/data/materi";
import { KISAH_NYATA } from "@/data/studi-kasus";
import { LATIHAN, SEMUA_KASUS } from "@/data/studi-latihan";
import { evaluasiMinggu, type JualRingkas } from "@/lib/evaluasi";
import { SINYAL_KOSONG, statusJalur } from "@/lib/jalur";
import { konteksMentor, MAKS_KONTEKS } from "@/lib/konteks-mentor";
import { hitungRencana, nilaiRencana, periksaRencana, rapikanRencana, RENCANA_KOSONG, rencanaTerisi, type Rencana } from "@/lib/rencana";

const R = (x: Partial<Rencana> = {}): Rencana => ({ ...RENCANA_KOSONG, menu: "Risol", satuan: "pcs", hpp: 2000, harga: 5000, hasil: 20, menitMasak: 60, modal: 500000, alat: 100000, belanja: 60000, lain: 40000, porsi: 20, target: 1000000, ...x });
const kode = (r: Rencana) => periksaRencana(r).map((p) => p.k);

describe("rencana usaha", () => {
  it("menghitung untung, tiga keadaan, dan balik modal", () => {
    const h = hitungRencana(R());
    expect(h.untungPorsi).toBe(3000);
    expect(h.modalPakai).toBe(200000);
    expect(h.cadangan).toBe(300000);
    expect(h.keadaan.map((k) => [k.porsi, k.untungHari, k.balikModal])).toEqual([[10, 30000, 7], [20, 60000, 4], [30, 90000, 3]]);
    expect(h.porsiTarget).toBe(13); // 1.000.000 / 26 / 3.000 = 12,8
    expect(nilaiRencana(R()).k).toBe("siap");
  });
  it("lapak yang sepi ikut menanggung sisa, PO tidak", () => {
    const [sepi] = hitungRencana(R({ cara: "lapak" })).keadaan;
    expect(sepi.sisa).toBe(10);
    expect(sepi.untungHari).toBe(10 * 3000 - 10 * 2000);
    expect(hitungRencana(R({ cara: "po" })).keadaan[0].sisa).toBe(0);
  });
  it("biaya tetap dan komisi mengurangi untung", () => {
    const h = hitungRencana(R({ biayaBulanan: 260000, cara: "ojol", komisi: 20 }));
    expect(h.untungPorsi).toBe(2000);
    expect(h.keadaan[1].untungHari).toBe(20 * 2000 - 10000);
    expect(h.porsiImpas).toBe(5);
  });
  it("harga di bawah modal: jangan, dan tidak pernah balik modal", () => {
    const r = R({ harga: 1500 });
    expect(kode(r)[0]).toBe("rugi");
    expect(nilaiRencana(r).k).toBe("jangan");
    expect(hitungRencana(r).keadaan.every((k) => k.balikModal === null)).toBe(true);
    expect(hitungRencana(r).porsiImpas).toBeNull();
  });
  it("modal kurang ditandai bahaya", () => {
    const r = R({ modal: 150000 });
    expect(kode(r)).toContain("modal");
    expect(nilaiRencana(r).k).toBe("jangan");
  });
  it("target yang melebihi waktu masak disebut terlalu berat", () => {
    expect(kode(R({ target: 20000000 }))).toContain("berat");
  });
  it("harga aman benar-benar lolos pemeriksaan harga", () => {
    for (const komisi of [0, 15, 20]) {
      const r = R({ harga: 2100, komisi, cara: komisi ? "ojol" : "po" });
      const k = kode({ ...r, harga: hitungRencana(r).hargaAman });
      expect(k).not.toContain("rugi");
      expect(periksaRencana({ ...r, harga: hitungRencana(r).hargaAman }).some((p) => p.nada === "bahaya" && p.k === "tipis")).toBe(false);
    }
  });
  it("isian kosong atau rusak tidak menghasilkan NaN", () => {
    expect(rencanaTerisi(RENCANA_KOSONG)).toBe(false);
    expect(nilaiRencana(RENCANA_KOSONG).k).toBe("kosong");
    for (const x of [null, 5, [], { harga: "x", hpp: NaN, porsi: -3, cara: "constructor", hariJualan: 900 }, { hariJualan: 0, jamPerHari: 0, hasil: 0 }]) {
      const r = rapikanRencana(x);
      expect(r.cara).toBe("po");
      expect(JSON.stringify(hitungRencana(r))).not.toMatch(/NaN|Infinity/);
      expect(r.hariJualan).toBeLessThanOrEqual(31);
    }
  });
  it("rencana paling panjang tetap muat di batas SQL (4.000 huruf)", () => {
    const p = "\"".repeat(900);
    const r = rapikanRencana({ menu: p, resep: p, satuan: p, pembeli: p, pesaing: p, alatBeli: "a".repeat(900) });
    expect(JSON.stringify(r).length).toBeLessThan(3800);
  });
});

describe("jalur mentor", () => {
  it("siswa baru mulai di tahap 1, centang lama terbawa", () => {
    const s = statusJalur(SINYAL_KOSONG, { "pilih-menu": true });
    expect(s.aktif?.i).toBe(0);
    expect(s.tahap[0].selesai).toBe(1);
    expect(s.berikut.map((t) => t.k)).not.toContain("pilih-menu");
  });
  it("penjual lama langsung ke tahap buka", () => {
    expect(statusJalur({ ...SINYAL_KOSONG, hariJual: 12 }, {}).aktif?.tahap.k).toBe("buka");
  });
  it("data siswa mencentang tugas sendiri", () => {
    const s = statusJalur({ ...SINYAL_KOSONG, rencana: R(), hpp: 1 }, {});
    expect(s.tahap[1].selesai).toBeGreaterThanOrEqual(3);
  });
  it("kunci unik dan muat di profiles.checklist", () => {
    const k = SEMUA_TUGAS.map((t) => t.k);
    expect(new Set([...k, ...TAHAP.map((t) => t.k)]).size).toBe(k.length + TAHAP.length);
    expect(JSON.stringify(Object.fromEntries(k.map((x) => [x, true]))).length).toBeLessThan(1500);
    for (const lama of ["pilih-menu", "hitung-hpp", "belanja", "masak-coba", "tes-rasa", "promosi", "toko", "pesanan"]) expect(k).toContain(lama);
  });
});

describe("tautan dan isi", () => {
  const adaHalaman = (href: string) => {
    const [jalur, jangkar] = href.split("#");
    const p = jalur.split("?")[0];
    if (jangkar) expect(TAHAP.some((t) => t.k === jangkar) || SEMUA_TUGAS.some((t) => t.k === jangkar), href).toBe(true);
    return existsSync(`src/app/(app)${p === "/" ? "" : p}/page.tsx`);
  };
  it("semua tombol tugas, kasus, dan alat menuju halaman yang ada", () => {
    const semua = [...SEMUA_TUGAS.flatMap((t) => (t.aksi ? [t.aksi.href] : [])), ...SEMUA_KASUS.map((k) => k.terapkan.href), ...SEMUA_ALAT.map((a) => a.href)];
    for (const h of semua) expect(adaHalaman(h), h).toBe(true);
  });
  it("video dan studi kasus di tugas benar-benar ada", () => {
    for (const t of SEMUA_TUGAS) {
      if (t.video) expect(KELAS.find((k) => k.slug === t.video!.kelas)?.bagian.flatMap((b) => b.isi).some((m) => m.id === t.video!.id), t.k).toBe(true);
      if (t.kasus) expect(SEMUA_KASUS.some((k) => k.slug === t.kasus), t.k).toBe(true);
    }
  });
  it("kisah nyata punya sumber, latihan diberi tanda contoh", () => {
    expect(KISAH_NYATA.length).toBeGreaterThanOrEqual(6);
    for (const k of KISAH_NYATA) expect(k.sumber?.url, k.slug).toMatch(/^https:\/\//);
    for (const k of LATIHAN) {
      expect(k.sumber).toBeUndefined();
      expect(k.usaha).toMatch(/^Contoh:/);
    }
    expect(new Set(SEMUA_KASUS.map((k) => k.slug)).size).toBe(SEMUA_KASUS.length);
    for (const k of SEMUA_KASUS) expect(k.pilihan.filter((p) => p.baik).length, k.slug).toBe(1);
  });
  it("tidak ada tanda pisah panjang atau angka rusak di teks", () => {
    expect(JSON.stringify([TAHAP, SEMUA_KASUS])).not.toMatch(/—|NaN|undefined|Infinity/);
  });
  it("SQL: hanya pemilik yang bisa membaca rencananya", () => {
    const sql = readFileSync("supabase/migrasi-rencana-usaha.sql", "utf8");
    expect(sql).toMatch(/enable row level security/);
    expect(sql).toMatch(/revoke all on public\.rencana_usaha from anon/);
    expect(sql).not.toMatch(/drop table|truncate|delete from/i);
  });
});

describe("evaluasi mingguan dan konteks mentor", () => {
  const hari = (tanggal: string, x: Partial<JualRingkas> = {}): JualRingkas => ({ tanggal, nama_menu: "Risol", jumlah: 20, harga: 5000, modal: 2000, ...x });
  const minggu = (awal: number, x?: Partial<JualRingkas>) => [0, 1, 2, 3, 4].map((i) => hari(`2026-12-${String(awal + i).padStart(2, "0")}`, x));
  const kini = "2026-12-30";
  it("belum pernah jualan: tidak ada evaluasi", () => {
    expect(evaluasiMinggu([], false, null, kini)).toBeNull();
    expect(evaluasiMinggu([hari(kini)], false, null, kini)).toBeNull();
  });
  it("menemukan menu rugi, penurunan, dan minggu kosong", () => {
    expect(evaluasiMinggu(minggu(23, { harga: 1500 }), true, null, kini)!.temuan[0].k).toBe("rugi");
    expect(evaluasiMinggu([...minggu(16, { jumlah: 40 }), ...minggu(23)], true, null, kini)!.temuan.map((t) => t.k)).toContain("turun");
    expect(evaluasiMinggu(minggu(16), true, null, kini)!.temuan[0].k).toBe("berhenti");
    expect(evaluasiMinggu([...minggu(16), ...minggu(23)], true, null, kini)!.temuan.map((t) => t.k)).toEqual(["bagus"]);
  });
  it("konteks memuat angka siswa dan tidak melewati batas", () => {
    const p = "x".repeat(500);
    const r = rapikanRencana({ ...R(), pembeli: p, pesaing: p });
    const s = { ...SINYAL_KOSONG, rencana: r };
    const k = konteksMentor({ namaUsaha: p, kota: p, rencana: r, jalur: statusJalur(s, {}), evaluasi: evaluasiMinggu(minggu(23), true, r, kini), menu: Array.from({ length: 30 }, () => ({ nama: p, harga: 1, modal: 0 })), topik: p });
    expect(k.length).toBeLessThanOrEqual(MAKS_KONTEKS);
    expect(konteksMentor({ rencana: R(), jalur: null, evaluasi: null, menu: [] })).toMatch(/Risol.*Rp2\.000.*Rp5\.000/);
    expect(konteksMentor({ rencana: null, jalur: null, evaluasi: null, menu: [] })).toMatch(/belum diisi/);
  });
});
