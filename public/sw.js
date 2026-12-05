// Service worker WarungSkill: app tetap bisa dibuka saat sinyal hilang.
// - Halaman: ambil dari jaringan dulu, pakai salinan terakhir bila offline.
// - Berkas statis (JS/CSS/font/foto): ambil dari cache dulu, karena namanya berubah tiap rilis.
// Tidak pernah menyimpan /api atau data akun (Supabase ada di domain lain dan tidak disentuh).
const VERSI = "ws-v3";
const HALAMAN = `${VERSI}-halaman`;
const STATIS = `${VERSI}-statis`;
const AWAL = ["/", "/resep", "/hpp", "/harga-bahan", "/manifest.webmanifest", "/icon.svg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(HALAMAN).then((c) => c.addAll(AWAL)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((k) => Promise.all(k.filter((n) => !n.startsWith(VERSI)).map((n) => caches.delete(n))))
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
