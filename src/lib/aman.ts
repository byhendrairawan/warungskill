/** Hanya izinkan tujuan internal setelah masuk (cegah open redirect ke situs lain). */
export function tujuanAman(v: string | null | undefined) {
  return v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") && !v.startsWith("/masuk") ? v : "/";
}
