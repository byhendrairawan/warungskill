import Editor from "./Editor";
import { cariResep, kartu } from "@/data/katalog";

export default async function Halaman({ searchParams }: { searchParams: Promise<{ dari?: string }> }) {
  const r = cariResep((await searchParams).dari);
  return <Editor templat={r ? kartu(r) : null} />;
}
