/* Service worker PWA — Quelques mots.
 * Cache prudent : jamais de /api/* ni de page authentifiée en cache partagé. */
const CACHE = "quelquesmots-shell-v1";
const SHELL = [
  "/",
  "/offline",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-192.png",
  "/icons/badge-72.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Les réponses API (session, notifications, publications) ne sont jamais mises en cache.
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE).then((cache) => cache.put("/offline", copy));
          }
          return response;
        })
        .catch(async () => (await caches.match("/offline")) || (await caches.match("/")) || Response.error()),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          void caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })),
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  const title = data.title || "Quelques mots";
  const options = {
    body: data.body || "Un nouveau message t'attend sur Quelques mots.",
    icon: data.icon || "/icons/icon-192.png",
    badge: data.badgeIcon || "/icons/badge-72.png",
    tag: data.tag || "quelques-mots",
    data: { url: data.url || "/notifications", notificationId: data.notificationId || null },
    vibrate: [80, 40, 80],
  };
  // iOS (16.4+) met à jour le badge de l'icône même quand l'app est fermée.
  const badgeTask = typeof data.badge === "number" && typeof self.navigator?.setAppBadge === "function"
    ? self.navigator.setAppBadge(data.badge).catch(() => {})
    : Promise.resolve();
  // Safari exige qu'un push affiche toujours une notification visible.
  event.waitUntil(Promise.all([
    self.registration.showNotification(title, options),
    badgeTask,
  ]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/notifications", self.location.origin).pathname;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clients) => {
      const existing = clients.find((client) => new URL(client.url).origin === self.location.origin);
      if (existing) {
        await existing.focus();
        return existing.navigate(target);
      }
      return self.clients.openWindow(target);
    }),
  );
});
