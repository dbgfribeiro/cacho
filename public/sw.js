// Opens Cacho without internet, and shows reminders while it is closed.
const CACHE = 'cacho';
const SLOW = 3000;
const PICTURES = ['/favicon.svg', '/icon-192.png', '/apple-touch-icon.png', '/manifest.webmanifest'];

/** The files a page, script or style sheet asks for. Their names change with every version. */
const filesIn = (text) => [...text.matchAll(/assets\/[\w.-]+\.(?:js|css|woff2)/g)].map(([name]) => `/${name}`);

/** Keeps the page with every file it needs. The version before stays until all of them are here. */
async function keepApp(page) {
  const cache = await caches.open(CACHE);
  const html = await page.clone().text();
  if ((await (await cache.match('/'))?.text()) === html) return;

  const wanted = new Set();
  const get = async (path) => {
    if (wanted.has(path)) return;
    wanted.add(path);
    let file = await cache.match(path);
    if (!file) {
      file = await fetch(path);
      // The server answers with the page when a file does not exist.
      if (!file.ok || file.headers.get('Content-Type')?.includes('text/html')) throw new Error(`Missing: ${path}`);
      await cache.put(path, file.clone());
    }
    if (/\.(js|css)$/.test(path)) await Promise.all(filesIn(await file.text()).map(get));
  };
  await Promise.all([...PICTURES, ...filesIn(html)].map(get));
  await cache.put('/', page);
  for (const { url } of await cache.keys()) {
    const { pathname } = new URL(url);
    if (pathname !== '/' && !wanted.has(pathname)) await cache.delete(url);
  }
}

/** The newest version when there is a connection. The kept one when there is none, or it is slow. */
async function openPage(fromServer) {
  const slow = new Promise((resolve) => setTimeout(resolve, SLOW));
  const page = await Promise.race([fromServer, slow]).catch(() => undefined);
  return page?.ok ? page : ((await caches.match('/')) ?? fromServer);
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(fetch('/').then(keepApp).catch(() => undefined));
});
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  // Data never goes through here.
  if (request.method !== 'GET' || origin !== self.location.origin || pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') {
    const fromServer = fetch(request);
    event.waitUntil(fromServer.then((page) => (page.ok ? keepApp(page.clone()) : undefined)).catch(() => undefined));
    event.respondWith(openPage(fromServer));
  } else if (pathname.startsWith('/assets/')) {
    event.respondWith(caches.match(pathname).then((file) => file ?? fetch(request)));
  } else if (PICTURES.includes(pathname)) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(pathname)) ?? Response.error()));
  }
});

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
