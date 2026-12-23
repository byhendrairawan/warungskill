/**
 * Salin teks ke papan klip. navigator.clipboard tidak ada di sebagian browser dalam app (Instagram, Facebook)
 * dan HP lama, jadi ada cara cadangan. Mengembalikan false bila benar-benar gagal, supaya layar tidak
 * mengaku "Tersalin" padahal tidak.
 */
export async function salinTeks(teks: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(teks);
    return true;
  } catch {}
  // Cadangan: pilih isi textarea sementara lalu perintah salin bawaan browser
  try {
    const fokus = document.activeElement as HTMLElement | null;
    const el = document.createElement("textarea");
    el.value = teks;
    el.readOnly = true;
    el.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
    document.body.appendChild(el);
    el.select();
    el.setSelectionRange(0, teks.length);
    const ok = document.execCommand("copy");
    el.remove();
    fokus?.focus?.();
    return ok;
  } catch {
    return false;
  }
}
