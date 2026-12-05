// Service worker WarungSkill: app tetap bisa dibuka saat sinyal hilang.
// - Halaman: ambil dari jaringan dulu, pakai salinan terakhir bila offline.
// - Berkas statis (JS/CSS/font/foto): ambil dari cache dulu, karena namanya berubah tiap rilis.
// Tidak pernah menyimpan /api atau data akun (Supabase ada di domain lain dan tidak disentuh).
const VERSI = "ws-v4";
const HALAMAN = `${VERSI}-halaman`;
const STATIS = `${VERSI}-statis`;
const AWAL = ["/", "/resep", "/hpp", "/jualan", "/jualan/pesanan", "/harga-bahan", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(HALAMAN).then((c) => c.addAll(AWAL)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((k) => Promise.all(k.filter((n) => !n.startsWith(VERSI) && n !== PENGINGAT).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

const statis = (url) => url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/resep/") && url.pathname.endsWith(".webp") || /\.(png|svg|woff2)$/.test(url.pathname);

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (statis(url)) {
    e.respondWith(
      caches.match(req).then((ada) => ada || fetch(req).then((res) => {
        if (res.ok) { const salin = res.clone(); caches.open(STATIS).then((c) => c.put(req, salin)); }
        return res;
      })),
    );
    return;
  }

  if (req.mode === "navigate" || req.headers.get("RSC") === "1") {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok && req.mode === "navigate") { const salin = res.clone(); caches.open(HALAMAN).then((c) => c.put(req, salin)); }
        return res;
      }).catch(() => caches.match(req).then((ada) => ada || (req.mode === "navigate" ? caches.match("/") : Response.error()))),
    );
  }
});

// ---- Pengingat (catat jualan, pesanan diambil) ----
// Halaman mengirim daftar jadwal lewat postMessage; disimpan di cache supaya bisa dibaca saat
// browser membangunkan service worker lewat sinkron berkala (Chrome Android, app terpasang).
const PENGINGAT = "ws-pengingat";
const KUNCI_JADWAL = "/__jadwal";
const KUNCI_TERKIRIM = "/__terkirim";

async function bacaJson(kunci, def) {
  try {
    const r = await (await caches.open(PENGINGAT)).match(kunci);
    return r ? await r.json() : def;
  } catch { return def; }
}
async function tulisJson(kunci, v) {
  try { await (await caches.open(PENGINGAT)).put(kunci, new Response(JSON.stringify(v), { headers: { "Content-Type": "application/json" } })); } catch {}
}

async function tampilkanJatuhTempo() {
  const jadwal = await bacaJson(KUNCI_JADWAL, []);
  const terkirim = await bacaJson(KUNCI_TERKIRIM, {});
  const kini = Date.now();
  for (const j of jadwal) {
    if (j.waktu > kini || j.waktu < kini - 36 * 3600000 || terkirim[j.id]) continue;
    // tag sama dengan notifikasi dari halaman, jadi tidak muncul dobel
    await self.registration.showNotification(j.judul, { body: j.isi, tag: j.id, icon: "/ikon-192.png", badge: "/ikon-192.png", data: { url: j.url } });
    terkirim[j.id] = kini;
  }
  for (const k of Object.keys(terkirim)) if (terkirim[k] < kini - 7 * 86400000) delete terkirim[k];
  await tulisJson(KUNCI_TERKIRIM, terkirim);
}

self.addEventListener("message", (e) => {
  if (e.data && e.data.tipe === "jadwal" && Array.isArray(e.data.jadwal)) e.waitUntil(tulisJson(KUNCI_JADWAL, e.data.jadwal.slice(0, 300)));
});

self.addEventListener("periodicsync", (e) => {
  if (e.tag === "ws-pengingat") e.waitUntil(tampilkanJatuhTempo());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((daftar) => {
      const ada = daftar.find((c) => new URL(c.url).origin === self.location.origin);
      if (ada) { ada.focus(); return ada.navigate(url); }
      return self.clients.openWindow(url);
    }),
  );
});
