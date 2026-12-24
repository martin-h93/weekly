const CACHE = "weekly-shell-v2";
const SHELL = ["./", "index.html", "offline.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "badge-96.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("weekly-shell-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/addon/")) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && !url.search) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === "navigate" ? caches.match("index.html").then((i) => i || caches.match("offline.html")) : Response.error())))
  );
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.t || "weekly", { body: d.b || "", icon: "icon-192.png", badge: "badge-96.png", tag: d.g || undefined, data: { u: d.u || "./" } }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.u) || "./", self.registration.scope);
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const home = new URL(self.registration.scope).pathname;
      const c = list.find((x) => new URL(x.url).pathname.replace(/index\.html$/, "") === home);
      if (c) {
        c.postMessage({ film: +url.searchParams.get("film") || 0 });
        return c.focus();
      }
      return self.clients.openWindow(url.href);
    })
  );
});
