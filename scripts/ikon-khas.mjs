// Membuat src/components/ikon.tsx dari docs/ikon/icons.json (jalankan manual bila ikon diubah):
//   python3 -I .claude/skills/generate-icons/scripts/validate.py docs/ikon/icons.json --strict
//   node scripts/ikon-khas.mjs
import { readFile, writeFile } from "node:fs/promises";

const { icons } = JSON.parse(await readFile("docs/ikon/icons.json", "utf8"));
const komponen = (n) => "Ikon" + n.split("-").map((k) => k[0].toUpperCase() + k.slice(1)).join("");

const isi = icons.map(({ name, note, shapes }) => {
  const bentuk = shapes.map(({ tone, type, paint, ...attr }, i) => {
    const kelas = tone === "isi" ? "ikon-isi" : paint === "fill" ? "ikon-titik" : null;
    const a = Object.entries({ ...attr, ...(kelas ? { className: kelas } : {}), key: String(i) }).map(([k, v]) => `${k}: ${JSON.stringify(String(v))}`);
    return `  ["${type}", { ${a.join(", ")} }],`;
  });
  return `/** ${note} */\nexport const ${komponen(name)} = createLucideIcon("ikon-${name}", [\n${bentuk.join("\n")}\n]);`;
});

await writeFile(
  "src/components/ikon.tsx",
  `import { createLucideIcon } from "lucide-react";
/**
 * Ikon khas WarungSkill. DIBUAT OTOMATIS dari docs/ikon/icons.json oleh scripts/ikon-khas.mjs: jangan diubah di sini.
 * Garis 2 di grid 24 supaya sepadan dengan Lucide, ditambah satu bidang kunyit (.ikon-isi di globals.css).
 * Warna bidang bisa diganti dari induknya lewat --ikon-isi.
 */
${isi.join("\n")}
`,
);
console.log(`${icons.length} ikon ditulis`);
