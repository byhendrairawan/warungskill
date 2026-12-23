// Pembuat berkas Excel (.xlsx) kecil tanpa pustaka tambahan: beberapa lembar berisi teks & angka.
// Isi sel ditulis sebagai teks biasa (inlineStr), jadi "=..." dari pengguna tidak dijalankan sebagai rumus.
export type Sel = string | number | boolean | null | undefined;
export type Lembar = { nama: string; baris: Sel[][] };

const aman = (s: string) =>
  s
    // Karakter kontrol & separuh emoji membuat Excel menolak berkasnya
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g, (c) => (c.length === 2 ? c : ""))
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function kolom(n: number) {
  let s = "";
  for (let i = n + 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s;
  return s;
}

function xmlLembar(baris: Sel[][]) {
  const lebar: number[] = [];
  baris.slice(0, 200).forEach((b) => b.forEach((v, i) => { lebar[i] = Math.min(48, Math.max(lebar[i] ?? 8, String(v ?? "").length + 2)); }));
  const isi = baris.map((b, y) => {
    const sel = b.map((v, x) => {
      if (v === null || v === undefined || v === "") return "";
      const di = `${kolom(x)}${y + 1}`;
      const gaya = y === 0 ? ' s="1"' : "";
      if (typeof v === "number" && Number.isFinite(v)) return `<c r="${di}"${gaya}><v>${v}</v></c>`;
      const t = typeof v === "boolean" ? (v ? "Ya" : "Tidak") : String(v).slice(0, 32_000);
      return `<c r="${di}"${gaya} t="inlineStr"><is><t xml:space="preserve">${aman(t)}</t></is></c>`;
    });
    return `<row r="${y + 1}">${sel.join("")}</row>`;
  });
  const cols = lebar.length ? `<cols>${lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` : "";
  return `${KEPALA}<worksheet xmlns="${NS}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${isi.join("")}</sheetData></worksheet>`;
}

const KEPALA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG = "http://schemas.openxmlformats.org/package/2006";

const TABEL_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(b: Uint8Array) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = TABEL_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Zip tanpa kompresi: cukup untuk .xlsx dan tidak butuh pustaka */
function zip(berkas: [string, string][]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder();
  const bagian: Uint8Array[] = [];
  const pusat: Uint8Array[] = [];
  let posisi = 0;
  for (const [nama, teks] of berkas) {
    const n = enc.encode(nama);
    const d = enc.encode(teks);
    const crc = crc32(d);
    const umum = (v: DataView, o: number) => {
      v.setUint16(o, 20, true);
      v.setUint16(o + 2, 0x0800, true); // nama berkas UTF-8
      v.setUint16(o + 8, 0x21, true); // tanggal zip paling awal (1 Jan 1980)
      v.setUint32(o + 10, crc, true);
      v.setUint32(o + 14, d.length, true);
      v.setUint32(o + 18, d.length, true);
      v.setUint16(o + 22, n.length, true);
    };
    const lokal = new Uint8Array(30 + n.length);
    const vl = new DataView(lokal.buffer);
    vl.setUint32(0, 0x04034b50, true);
    umum(vl, 4);
    lokal.set(n, 30);
    const c = new Uint8Array(46 + n.length);
    const vc = new DataView(c.buffer);
    vc.setUint32(0, 0x02014b50, true);
    vc.setUint16(4, 20, true);
    umum(vc, 6);
    vc.setUint32(42, posisi, true);
    c.set(n, 46);
    bagian.push(lokal, d);
    pusat.push(c);
    posisi += lokal.length + d.length;
  }
  const panjangPusat = pusat.reduce((s, x) => s + x.length, 0);
  const akhir = new Uint8Array(22);
  const va = new DataView(akhir.buffer);
  va.setUint32(0, 0x06054b50, true);
  va.setUint16(8, berkas.length, true);
  va.setUint16(10, berkas.length, true);
  va.setUint32(12, panjangPusat, true);
  va.setUint32(16, posisi, true);
  const hasil = new Uint8Array(posisi + panjangPusat + 22);
  let o = 0;
  for (const x of [...bagian, ...pusat, akhir]) {
    hasil.set(x, o);
    o += x.length;
  }
  return hasil;
}

export function buatXlsx(lembar: Lembar[]) {
  const nama = lembar.map((l) => aman(l.nama.replace(/[\\/?*[\]:]/g, " ").slice(0, 31)));
  return zip([
    ["[Content_Types].xml", `${KEPALA}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${lembar.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${KEPALA}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${KEPALA}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${nama.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${KEPALA}<Relationships xmlns="${PKG}/relationships">${lembar.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${lembar.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `${KEPALA}<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...lembar.map((l, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, xmlLembar(l.baris)]),
  ]);
}
