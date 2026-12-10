/* CODE — Service Worker para Web Push propio
   Muestra la notificación cuando llega un push y abre la página al pulsarla.
   No contiene ninguna clave privada: la clave pública VAPID vive en la página
   y la privada debe guardarse solo como secreto en el servidor que envía. */
"use strict";

var APP_URL = "https://vbenyx.github.io/CodeRRHH/index.html";

self.addEventListener("install", function (event) {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

function targetUrl(data) {
  if (data && data.url) {
    var raw = String(data.url).trim();
    if (!raw || raw === "/") return APP_URL;
    try {
      var resolved = new URL(raw, self.registration.scope);
      if (!resolved.pathname || resolved.pathname === "/") return APP_URL;
      return resolved.href;
    } catch (e) { return APP_URL; }
  }
  return APP_URL;
}

function normalizeNotificationUrl(rawUrl) {
  if (!rawUrl) return APP_URL;
  var raw = String(rawUrl).trim();
  if (!raw || raw === "/") return APP_URL;
  try {
    var resolved = new URL(raw, self.registration.scope);
    if (!resolved.pathname || resolved.pathname === "/") return APP_URL;
    return resolved.href;
  } catch (e) { return APP_URL; }
}

self.addEventListener("push", function (event) {
  var data = {};
  if (event.data) {
    try { data = event.data.json(); }
    catch (e) {
      try { data = { body: event.data.text() }; } catch (e2) { data = {}; }
    }
  }
  var title = data.title || "CODE — Nueva solicitud";
  var body = data.body || "Un trabajador ha pedido vacaciones o asuntos personales. Entra para revisarla.";
  var iconUrl;
  var badgeUrl;
  try {
    iconUrl = new URL("icon-192.png", self.registration.scope).href;
    badgeUrl = new URL("icon-192.png", self.registration.scope).href;
  } catch (e) {
    iconUrl = undefined;
    badgeUrl = undefined;
  }
  var options = {
    body: body,
    icon: iconUrl,
    badge: badgeUrl,
    tag: data.tag || "code-solicitud",
    renotify: true,
    requireInteraction: false,
    vibrate: [120, 60, 120],
    data: { url: targetUrl(data) }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  var url = normalizeNotificationUrl(event.notification.data && event.notification.data.url);
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (clients) {
      for (var i = 0; i < clients.length; i++) {
        var c = clients[i];
        // Si ya hay una ventana de la app, enfocarla y llevarla a la página.
        if (c.url && c.url.indexOf("index.html") !== -1 && "focus" in c) {
          if ("navigate" in c) { try { c.navigate(url); } catch (e) {} }
          return c.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
      return null;
    })
  );
});
