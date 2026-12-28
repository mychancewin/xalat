/* Service Worker - نۆتفیکەیشن کاتێک ئەپەکە داخراوە */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let json = {};
  try { json = event.data.json(); } catch (e) {}
  const n = json.notification || {}, d = json.data || {};
  event.waitUntil(self.registration.showNotification(n.title || d.title || "خەڵات", {
    body: n.body || d.body || "ئاگادارییەکی نوێ گەیشت!",
    icon: "./app-icon-192.png",
    badge: "./app-icon-192.png",
    dir: "rtl",
    lang: "ku",
    vibrate: [200, 100, 200],
    data: { url: d.url || "./index.html" }
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "./index.html";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => c.url.includes("/xalat/"));
    return open ? open.focus() : self.clients.openWindow(url);
  }));
});
