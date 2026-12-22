import { createLucideIcon } from "lucide-react";
/**
 * Ikon khas WarungSkill yang tidak ada di Lucide. Digambar sendiri di grid 24, garis 2, ujung bulat,
 * supaya sepadan dengan ikon Lucide di sebelahnya. Sumber & alasan bentuk: docs/ikon/icons.json.
 */
/** Motor dengan boks antar: harga ojol (GoFood/GrabFood) */
export const IkonOjol = createLucideIcon("ikon-ojol", [
  ["rect", { x: "3", y: "3.5", width: "7.5", height: "6.5", rx: "1.5", key: "a" }],
  ["path", { d: "M3.5 13.5H11v5h4.5", key: "b" }],
  ["path", { d: "M13.5 5H16l1.9 11", key: "c" }],
  ["circle", { cx: "6.5", cy: "18.5", r: "2.5", key: "d" }],
  ["circle", { cx: "18", cy: "18.5", r: "2.5", key: "e" }],
]);
/** Kemasan berdiri (standing pouch) dengan label: label kemasan */
export const IkonLabelKemasan = createLucideIcon("ikon-label-kemasan", [
  ["path", { d: "M6.5 3h11v3.5l1.4 12.3a2 2 0 0 1-2 2.2H7.1a2 2 0 0 1-2-2.2L6.5 6.5z", key: "a" }],
  ["path", { d: "M6.5 6.5h11", key: "b" }],
  ["rect", { x: "9", y: "11", width: "6", height: "6", rx: "1", key: "c" }],
]);
/** Tusukan bakso/cilok: kategori jajanan gurih */
export const IkonJajanan = createLucideIcon("ikon-jajanan", [
  ["path", { d: "M3 21l3.1-3.1", key: "a" }],
  ["circle", { cx: "8.1", cy: "15.9", r: "2.75", key: "b" }],
  ["circle", { cx: "12", cy: "12", r: "2.75", key: "c" }],
  ["circle", { cx: "15.9", cy: "8.1", r: "2.75", key: "d" }],
  ["path", { d: "M17.9 6.1L21 3", key: "e" }],
]);
