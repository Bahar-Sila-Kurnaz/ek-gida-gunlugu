// Önce ağdan alır (güncellemeler hemen gelsin), internet yoksa önbellekten sunar.
const AD = "ek-gida-7";
const DOSYALAR = ["./", "index.html", "stil.css", "uygulama.js", "yas.js", "veri.js", "analiz.js", "manifest.webmanifest", "ikon.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(AD).then((c) => c.addAll(DOSYALAR)).then(() => self.skipWaiting())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then((y) => {
    if (y.ok) { const kopya = y.clone(); caches.open(AD).then((c) => c.put(e.request, kopya)); }
    return y;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
