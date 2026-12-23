// Shows reminders while Cacho is closed. It keeps nothing offline.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  const { id, title, body, url } = event.data.json();
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(title, { body, tag: id, icon: '/icon-192.png', data: { url } }),
      // Tells the server when it arrived, to check that reminders come on time.
      fetch('/api/reminders/received', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      }).catch(() => undefined),
    ]),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const { url } = event.notification.data;
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (!open) return self.clients.openWindow(url);
      // The app changes screen by itself, so nothing that is still being saved gets lost.
      open.postMessage({ open: url });
      return open.focus();
    })(),
  );
});
