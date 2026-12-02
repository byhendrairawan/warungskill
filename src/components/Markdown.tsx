// Penampil markdown sederhana & aman (tanpa HTML mentah) untuk jawaban AI
import { Fragment } from "react";

function inline(teks: string) {
  const bagian = teks.split(/(\*\*[^*]+\*\*)/g);
  return bagian.map((b, i) =>
    b.startsWith("**") && b.endsWith("**") ? <strong key={i}>{b.slice(2, -2)}</strong> : <Fragment key={i}>{b.replace(/(^|\s)\*(\S[^*]*\S)\*(?=\s|$)/g, "$1$2")}</Fragment>,
  );
}

export function Markdown({ teks }: { teks: string }) {
  const baris = teks.split("\n");
  const out: React.ReactNode[] = [];
  let daftar: { ol: boolean; items: string[] } | null = null;
  const tutup = () => {
    if (!daftar) return;
    const Tag = daftar.ol ? "ol" : "ul";
    out.push(
      <Tag key={out.length} className={`my-1 space-y-0.5 pl-5 ${daftar.ol ? "list-decimal" : "list-disc"}`}>
        {daftar.items.map((it, i) => <li key={i}>{inline(it)}</li>)}
      </Tag>,
    );
    daftar = null;
  };
  for (const l of baris) {
    const ul = l.match(/^\s*[-*•]\s+(.*)/);
    const ol = l.match(/^\s*\d+[.)]\s+(.*)/);
    const h = l.match(/^#{1,4}\s+(.*)/);
    if (ul || ol) {
      const isOl = !!ol;
      if (!daftar || daftar.ol !== isOl) { tutup(); daftar = { ol: isOl, items: [] }; }
      daftar.items.push((ul ?? ol)![1]);
      continue;
    }
    tutup();
    if (h) out.push(<p key={out.length} className="mt-2 font-bold">{inline(h[1])}</p>);
    else if (l.trim() === "") out.push(<div key={out.length} className="h-2" />);
    else out.push(<p key={out.length}>{inline(l)}</p>);
  }
  tutup();
  return <div className="leading-relaxed">{out}</div>;
}
