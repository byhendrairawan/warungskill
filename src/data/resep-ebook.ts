// Resep dari ebook di materi WarungSkill (Google Drive). Satu file per ebook, dibuat oleh scripts/resep-dari-ebook.py
// dari scripts/resep-ebook/<slug>.txt. Takaran bahan mengikuti ebook; langkah ditulis ulang dengan bahasa WarungSkill.
import { RESEP_PUDING } from "./resep-ebook-puding";
import { RESEP_AYAM_POPULER } from "./resep-ebook-ayam-populer";
import { RESEP_FROZEN_FOOD } from "./resep-ebook-frozen-food";
import { RESEP_PEMPEK } from "./resep-ebook-pempek";
import { RESEP_KUE_CAKE } from "./resep-ebook-kue-cake";
import { RESEP_DIMSUM } from "./resep-ebook-dimsum";
import { RESEP_AYAM_GEPREK } from "./resep-ebook-ayam-geprek";
import { RESEP_MARTABAK } from "./resep-ebook-martabak";
import { RESEP_KUE_KERING } from "./resep-ebook-kue-kering";
import { RESEP_ROTI } from "./resep-ebook-roti";
import { RESEP_NASI_GORENG } from "./resep-ebook-nasi-goreng";
import { RESEP_DESSERT_MANIS } from "./resep-ebook-dessert";
import { RESEP_SAMBAL_SAUS } from "./resep-ebook-sambal-saus";
import { RESEP_NY_LIEM } from "./resep-ebook-ny-liem";

export const RESEP_EBOOK = [...RESEP_PUDING, ...RESEP_AYAM_POPULER, ...RESEP_FROZEN_FOOD, ...RESEP_PEMPEK, ...RESEP_KUE_CAKE, ...RESEP_DIMSUM, ...RESEP_AYAM_GEPREK, ...RESEP_MARTABAK, ...RESEP_KUE_KERING, ...RESEP_ROTI, ...RESEP_NASI_GORENG, ...RESEP_DESSERT_MANIS, ...RESEP_SAMBAL_SAUS, ...RESEP_NY_LIEM];
