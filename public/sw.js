// Service worker WarungSkill: app tetap bisa dibuka saat sinyal hilang.
// - Halaman: ambil dari jaringan dulu; bila sinyal lambat (lebih dari 3 detik) atau offline, pakai salinan terakhir.
// - Berkas statis (JS/CSS/font/foto): ambil dari cache dulu, karena namanya berubah tiap rilis.
// Tidak pernah menyimpan /api atau data akun (Supabase ada di domain lain dan tidak disentuh).
const VERSI = "ws-v14";
const HALAMAN = `${VERSI}-halaman`;
const STATIS = `${VERSI}-statis`;
const AWAL = ["/", "/resep", "/hpp", "/jualan", "/jualan/pesanan", "/harga-bahan", "/manifest.webmanifest", "/icon.svg", "/ikon-192.png"];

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

const statis = (url) => url.pathname.startsWith("/_next/static/") || url.pathname === "/data/katalog.json" || url.pathname.startsWith("/ilustrasi/") || url.pathname.startsWith("/resep/") && url.pathname.endsWith(".webp") || /\.(png|svg|woff2)$/.test(url.pathname);

// Batasi isi cache statis (foto resep bisa ribuan): buang yang paling lama tersimpan
const MAKS_STATIS = 500;
async function rapikan() {
  const c = await caches.open(STATIS);
  const k = await c.keys();
  if (k.length > MAKS_STATIS) await Promise.all(k.slice(0, k.length - MAKS_STATIS).map((r) => c.delete(r)));
}
let tungguRapikan = null;

// Alamat berisi token sekali pakai (buat kata sandi, habis bayar) tidak boleh tersimpan di cache
const rahasia = (url) => url.pathname.startsWith("/masuk") || url.pathname.startsWith("/pembayaran") || url.pathname.startsWith("/akses") || /(token|code)/i.test(url.search);
const MAKS_HALAMAN = 80;
async function simpanHalaman(req, res) {
  const c = await caches.open(HALAMAN);
  await c.put(req, res);
  const k = await c.keys();
  // Halaman awal (AWAL) ditambahkan paling dulu saat pemasangan: jangan ikut terbuang
  const buang = k.filter((r) => !AWAL.includes(new URL(r.url).pathname));
  if (k.length > MAKS_HALAMAN) await Promise.all(buang.slice(0, k.length - MAKS_HALAMAN).map((r) => c.delete(r)));
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (statis(url)) {
    e.respondWith(
      caches.match(req).then((ada) => ada || fetch(req).then((res) => {
        if (res.ok) {
          const salin = res.clone();
          caches.open(STATIS).then((c) => c.put(req, salin)).then(() => {
            clearTimeout(tungguRapikan);
            tungguRapikan = setTimeout(rapikan, 5000);
          });
        }
        return res;
      })),
    );
    return;
  }

  if (req.mode === "navigate" || req.headers.get("RSC") === "1") {
    const jaringan = fetch(req).then((res) => {
      if (res.ok && req.mode === "navigate" && !rahasia(url)) simpanHalaman(req, res.clone()).catch(() => {});
      return res;
    });
    const cadangan = () => caches.match(req).then((ada) => ada || (req.mode === "navigate" ? caches.match("/") : undefined));
    if (req.mode !== "navigate") {
      e.respondWith(jaringan.catch(() => cadangan().then((ada) => ada || Response.error())));
      return;
    }
    // Sinyal lambat: setelah 3 detik tampilkan salinan terakhir halaman ini (bila ada), sambil
    // jaringan tetap memperbarui salinannya untuk kunjungan berikutnya.
    e.respondWith(new Promise((selesai) => {
      let beres = false;
      const pakai = (res) => { if (!beres && res) { beres = true; selesai(res); } };
      const t = setTimeout(() => caches.match(req).then(pakai), 3000);
      jaringan.then((res) => { clearTimeout(t); pakai(res); })
        .catch(() => { clearTimeout(t); cadangan().then((ada) => pakai(ada || Response.error())); });
    }));
    e.waitUntil(jaringan.catch(() => {}));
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
