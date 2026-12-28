/* PlanToRelocate notifications: shows pushes, opens the page on click, reports delivery and clicks. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

function report(data, type) {
  if (!data || !data.c) return Promise.resolve();
  return fetch("/api/push/event/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ c: data.c, k: data.k, t: type }), keepalive: true }).catch(() => {});
}

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: "PlanToRelocate", body: e.data ? e.data.text() : "" }; }
  const buttons = Array.isArray(d.buttons) ? d.buttons.slice(0, 2) : [];
  const options = {
    body: d.body || "",
    icon: d.icon,
    image: d.image,
    badge: "/favicon-96x96.png",
    tag: d.c || undefined,
    data: { url: d.url || "/", buttons: buttons, c: d.c, k: d.k },
    actions: buttons.map((b, i) => ({ action: "b" + i, title: b.title })),
  };
  e.waitUntil(self.registration.showNotification(d.title || "PlanToRelocate", options).then(() => report(options.data, "show")));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const data = e.notification.data || {};
  const i = e.action && e.action.startsWith("b") ? Number(e.action.slice(1)) : -1;
  const url = i >= 0 && data.buttons && data.buttons[i] ? data.buttons[i].url : data.url || "/";
  e.waitUntil(Promise.all([report(data, "click"), self.clients.openWindow(url)]));
});

self.addEventListener("notificationclose", (e) => {
  e.waitUntil(report(e.notification.data, "close"));
});

// The browser renewed the subscription: tell the site, so pushes keep arriving.
self.addEventListener("pushsubscriptionchange", (e) => {
  const old = e.oldSubscription;
  e.waitUntil(
    (e.newSubscription ? Promise.resolve(e.newSubscription) : self.registration.pushManager.subscribe(old ? old.options : { userVisibleOnly: true }))
      .then((sub) => fetch("/api/push/subscribe/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: sub.toJSON(), old: old ? old.endpoint : undefined }) }))
      .catch(() => {}),
  );
});
