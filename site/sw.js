// Offline copy, automatic updates and push notifications.
// The publish workflow replaces __BUILD__ with a fingerprint of the app files, so every change reaches the phone by itself.
const CACHE = "venture-app-__BUILD__", DATA = "venture-data";
const SHELL = ["./", "app.js", "style.css", "manifest.webmanifest", "content/principles.js", "content/principles2.js", "content/people.js", "content/problems.js", "content/library.js",
  "content/cases.js", "content/game.js", "content/money.js", "content/motivation.json", "icons/icon-192.png"];
const FEEDS = ["data/news.json", "data/opportunities.json", "data/videos.json", "data/stories/index.json"];

// All app files are fetched fresh and stored together, so old and new files never mix.
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const c = await caches.open(CACHE); await c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })));
    const d = await caches.open(DATA); await Promise.all(FEEDS.map(u => d.add(new Request(u, { cache: "reload" })).catch(() => {})));
  })());
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== DATA).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url), root = new URL("./", self.registration.scope).pathname;
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(root)) return;
  e.respondWith(url.pathname.startsWith(root + "data/") ? feed(e) : shell(e.request));
});
async function shell(req) {
  const c = await caches.open(CACHE);
  return await c.match(req, { ignoreSearch: true }) || (req.mode === "navigate" && await c.match("./")) || fetch(req);
}
// Fresh data first; fall back to the saved copy when offline or on a very slow signal.
async function feed(e) {
  const c = await caches.open(DATA), saved = await c.match(e.request, { ignoreSearch: true });
  const net = fetch(e.request, { cache: "no-cache" }).then(async r => { if (r.ok) await c.put(e.request, r.clone()); return r.ok || !saved ? r : saved; });
  if (!saved) return net;
  return Promise.race([net.catch(() => saved), new Promise(res => setTimeout(() => res(saved), 5000))]);
}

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
