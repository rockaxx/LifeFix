const version = "lifefix-static-v1";
const offline = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(version).then((cache) => cache.addAll([offline, "/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(Promise.all([
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("lifefix-static-") && key !== version).map((key) => caches.delete(key)))),
    self.clients.claim(),
  ]));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(offline)));
  } else if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.open(version).then(async (cache) => {
      const existing = await cache.match(request);
      if (existing) return existing;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone()).catch(() => undefined);
      return response;
    }));
  }
});

self.addEventListener("push", (event) => {
  event.waitUntil(self.registration.showNotification("LifeFix · NeverForget", {
    body: "A reminder is coming up. Open LifeFix to see the details.",
    icon: "/icon-192.png",
    tag: "lifefix-reminder",
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/tools/reminders"));
});
