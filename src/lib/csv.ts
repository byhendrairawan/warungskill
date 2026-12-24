/**
 * Satu sel CSV. Teks yang diketik pengguna dan berawalan = + - @ dianggap rumus oleh Excel,
 * jadi diberi tanda petik tunggal di depannya supaya tampil sebagai teks biasa.
 */
export function selCsv(v: string | number) {
  const s = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
