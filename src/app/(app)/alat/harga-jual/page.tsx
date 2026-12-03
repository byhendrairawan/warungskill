import HargaJual from "./HargaJual";

export const metadata = { title: "Harga Ojol, Reseller & Paket" };

type Cari = Promise<Record<string, string | string[] | undefined>>;
const satu = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const angkaAman = (v: string) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n < 100_000_000 ? Math.round(n) : 0;
};

export default async function Halaman({ searchParams }: { searchParams: Cari }) {
  const s = await searchParams;
  return <HargaJual awal={{ nama: satu(s.nama).slice(0, 80), hpp: angkaAman(satu(s.hpp)), jual: angkaAman(satu(s.jual)) }} />;
}
