// Pasang app ke layar utama HP (PWA). Event "beforeinstallprompt" bisa datang sebelum komponen
// mana pun siap, jadi ditangkap sekali di sini dan disimpan.
type PromptPasang = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let tertangkap: PromptPasang | null = null;
const pendengar = new Set<() => void>();

export function tangkapPasang() {
  if (typeof window === "undefined" || (window as { __wsPasang?: boolean }).__wsPasang) return;
  (window as { __wsPasang?: boolean }).__wsPasang = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    tertangkap = e as PromptPasang;
    pendengar.forEach((f) => f());
  });
  window.addEventListener("appinstalled", () => {
    tertangkap = null;
    pendengar.forEach((f) => f());
  });
}

export const bisaPasang = () => !!tertangkap;
export function dengarPasang(f: () => void): () => void {
  pendengar.add(f);
  return () => {
    pendengar.delete(f);
  };
}

export async function pasangSekarang(): Promise<boolean> {
  if (!tertangkap) return false;
  const p = tertangkap;
  await p.prompt();
  const { outcome } = await p.userChoice;
  tertangkap = null;
  pendengar.forEach((f) => f());
  return outcome === "accepted";
}

/** Sudah dibuka sebagai app terpasang (bukan di tab browser)? */
export const sudahTerpasang = () =>
  typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);

export const iPhone = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
