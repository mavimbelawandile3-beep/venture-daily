// Offline copy + push notifications.
const CACHE = "venture-v2";
const SHELL = ["./", "app.js", "style.css", "manifest.webmanifest", "content/principles.js", "content/people.js",
  "content/problems.js", "content/library.js", "content/game.js", "content/motivation.json", "icons/icon-192.png",
  "data/news.json", "data/opportunities.json", "data/videos.json"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

// Fresh copy first; fall back to the saved copy when offline or on a very slow signal.
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; });
    e.waitUntil(net.catch(() => {}));
    const saved = await cache.match(e.request, { ignoreSearch: true }) || (e.request.mode === "navigate" && await cache.match("./"));
    if (!saved) return net;
    const slow = new Promise(res => setTimeout(() => res(saved), 5000));
    return Promise.race([net.catch(() => saved), slow]);
  })());
});

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data.json(); } catch { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Venture Daily", {
    body: d.body || "Open the app for this week's update.", icon: "icons/icon-192.png", data: { tab: d.tab || "daily" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL("./#" + e.notification.data.tab, self.registration.scope).href;
  e.waitUntil((async () => {
    const [w] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (!w) return self.clients.openWindow(url);
    await w.focus();
    w.postMessage({ tab: e.notification.data.tab });
  })());
});
