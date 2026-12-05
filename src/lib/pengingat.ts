// Pengingat & notifikasi di HP. Notifikasi dikirim lewat service worker supaya tetap muncul
// di HP Android walau app sedang di latar belakang. Jadwal disimpan di HP (localStorage) dan
// dicek setiap app dibuka / kembali dibuka, serta lewat sinkron berkala bila browser mendukung.

export type Jadwal = { id: string; waktu: number; judul: string; isi: string; url: string };
export type SetelanPengingat = { aktif: boolean; jamCatat: string /* "20:00" */; po: boolean };

const LS_JADWAL = "ws_jadwal";
const LS_SETEL = "ws_pengingat";
const LS_TERKIRIM = "ws_terkirim";
export const SETELAN_AWAL: SetelanPengingat = { aktif: false, jamCatat: "20:00", po: true };

function baca<T>(k: string, def: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : def;
  } catch {
    return def;
  }
}
function tulis(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
}

export const bacaSetelan = () => ({ ...SETELAN_AWAL, ...baca<Partial<SetelanPengingat>>(LS_SETEL, {}) });
export const tulisSetelan = (s: SetelanPengingat) => tulis(LS_SETEL, s);

export const didukung = () => typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;

export async function mintaIzin(): Promise<NotificationPermission | "tidak-didukung"> {
  if (!didukung()) return "tidak-didukung";
  if (Notification.permission !== "default") return Notification.permission;
  return await Notification.requestPermission();
}

/** Ganti semua jadwal dengan awalan tertentu (mis. "po-") dengan daftar baru */
export function aturJadwal(awalan: string, baru: Jadwal[]) {
  const lain = baca<Jadwal[]>(LS_JADWAL, []).filter((j) => !j.id.startsWith(awalan));
  tulis(LS_JADWAL, [...lain, ...baru].slice(-200));
  kirimKeSW();
}

/** Jadwal yang sudah waktunya & belum pernah dikirim (pure, untuk diuji) */
export function jatuhTempo(jadwal: Jadwal[], terkirim: Record<string, number>, sekarang: number, kadaluarsa = 36 * 3600_000) {
  return jadwal.filter((j) => j.waktu <= sekarang && j.waktu > sekarang - kadaluarsa && !terkirim[j.id]);
}

/** Jadwal harian "catat jualan" untuk hari ini pada jam tertentu */
export function jadwalCatatHarian(jam: string, sekarang = new Date()): Jadwal {
  const [h, m] = jam.split(":").map(Number);
  const t = new Date(sekarang);
  t.setHours(h || 20, m || 0, 0, 0);
  const id = `catat-${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`;
  return { id, waktu: t.getTime(), judul: "Sudah catat jualan hari ini?", isi: "Catat sebentar supaya untung harianmu kelihatan.", url: "/jualan" };
}

/** Daftar jadwal yang berlaku sesuai setelan (dipakai halaman & service worker) */
export function jadwalAktif(jadwal: Jadwal[], s: SetelanPengingat, sekarang = new Date()): Jadwal[] {
  if (!s.aktif) return [];
  const harian = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sekarang);
    d.setDate(d.getDate() + i);
    return jadwalCatatHarian(s.jamCatat, d);
  });
  return [...jadwal.filter((j) => s.po || !j.id.startsWith("po-")), ...harian];
}

/** Kirim jadwal ke service worker, supaya pengingat bisa muncul lewat sinkron berkala walau app tertutup */
export function kirimKeSW() {
  if (!didukung()) return;
  const daftar = jadwalAktif(baca<Jadwal[]>(LS_JADWAL, []), bacaSetelan());
  navigator.serviceWorker.ready
    .then((reg) => reg.active?.postMessage({ tipe: "jadwal", jadwal: daftar }))
    .catch(() => {});
}

/** Tampilkan notifikasi yang sudah waktunya. Dipanggil saat app dibuka atau kembali ke depan. */
export async function cekPengingat() {
  if (!didukung() || Notification.permission !== "granted") return;
  const jadwal = jadwalAktif(baca<Jadwal[]>(LS_JADWAL, []), bacaSetelan());
  if (!jadwal.length) return;
  const terkirim = baca<Record<string, number>>(LS_TERKIRIM, {});
  const sekarang = Date.now();
  const due = jatuhTempo(jadwal, terkirim, sekarang);
  if (!due.length) return;
  const reg = await navigator.serviceWorker.ready.catch(() => null);
  for (const j of due) {
    try {
      if (reg) await reg.showNotification(j.judul, { body: j.isi, tag: j.id, icon: "/ikon-192.png", badge: "/ikon-192.png", data: { url: j.url } });
      else new Notification(j.judul, { body: j.isi, tag: j.id, icon: "/ikon-192.png" });
      terkirim[j.id] = sekarang;
    } catch {}
  }
  // Buang catatan "terkirim" yang sudah lama supaya penyimpanan tidak membengkak
  for (const [k, v] of Object.entries(terkirim)) if (v < sekarang - 7 * 86400_000) delete terkirim[k];
  tulis(LS_TERKIRIM, terkirim);
}

/** Minta browser membangunkan app berkala (Chrome Android, app yang sudah dipasang) */
export async function daftarSinkronBerkala() {
  try {
    const reg = (await navigator.serviceWorker.ready) as ServiceWorkerRegistration & { periodicSync?: { register(tag: string, o: { minInterval: number }): Promise<void> } };
    const izin = await navigator.permissions?.query({ name: "periodic-background-sync" as PermissionName }).catch(() => null);
    if (reg.periodicSync && izin?.state === "granted") await reg.periodicSync.register("ws-pengingat", { minInterval: 6 * 3600_000 });
  } catch {}
  kirimKeSW();
}
