import type { Metadata } from "next";
import IdeUsaha from "./IdeUsaha";

export const metadata: Metadata = { title: "Ide usaha dari modal", description: "Masukkan modal, dapatkan saran menu yang muat beserta perkiraan untung dan balik modal." };

export default function Halaman() {
  return <IdeUsaha />;
}
