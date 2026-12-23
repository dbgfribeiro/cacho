import { describe, expect, it, vi } from 'vitest';
import code from '../../public/sw.js?raw';

/** Runs the file that shows reminders, with a stand-in for the phone. */
function start(windows: object[] = []) {
  const on: Record<string, (event: object) => void> = {};
  const phone = {
    showNotification: vi.fn(() => Promise.resolve()),
    openWindow: vi.fn(() => Promise.resolve()),
    fetch: vi.fn(() => Promise.reject(new Error('offline'))),
  };
  const self = {
    addEventListener: (name: string, listener: (event: object) => void) => (on[name] = listener),
    skipWaiting: () => undefined,
    location: { origin: 'https://cacho.test' },
    registration: { showNotification: phone.showNotification },
    clients: { matchAll: () => Promise.resolve(windows), openWindow: phone.openWindow },
  };
  // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call
  new Function('self', 'fetch', code)(self, phone.fetch);
  const send = async (name: string, event: object) => {
    let work: Promise<unknown> | undefined;
    on[name]?.({ ...event, waitUntil: (promise: Promise<unknown>) => (work = promise) });
    await work;
  };
  return { ...phone, send };
}
const tap = () => ({ notification: { close: vi.fn(), data: { url: '/snacks/morning' } } });

describe('a reminder on the phone', () => {
  it('shows even when the server cannot be told', async () => {
    const phone = start();
    await phone.send('push', { data: { json: () => ({ id: 'x', title: 'Snack', body: 'Banana', url: '/snacks/morning' }) } });
    expect(phone.showNotification).toHaveBeenCalledWith('Snack', expect.objectContaining({ body: 'Banana', tag: 'x', data: { url: '/snacks/morning' } }));
    expect(phone.fetch).toHaveBeenCalledWith('/api/reminders/received', expect.objectContaining({ body: '{"id":"x"}' }));
  });

  it('opens the suggestion, in the app when it is already open', async () => {
    const closed = start();
    await closed.send('notificationclick', tap());
    expect(closed.openWindow).toHaveBeenCalledWith('/snacks/morning');
    const app = { focus: vi.fn(), postMessage: vi.fn() };
    const open = start([app]);
    await open.send('notificationclick', tap());
    expect(app.postMessage).toHaveBeenCalledWith({ open: '/snacks/morning' });
    expect([app.focus.mock.calls.length, open.openWindow.mock.calls.length]).toEqual([1, 0]);
  });
});

describe('the app without internet', () => {
  const html = '<script src="/assets/index-A.js"></script><link href="/assets/index-B.css">';
  const published: Record<string, string> = {
    '/': html, '/assets/index-A.js': 'import("assets/Progress-C.js")', '/assets/index-B.css': 'url(/assets/font-D.woff2)',
    '/assets/Progress-C.js': '', '/assets/font-D.woff2': '',
    '/favicon.svg': '', '/icon-192.png': '', '/apple-touch-icon.png': '', '/manifest.webmanifest': '',
  };

  /** The same file, with a stand-in for the network and for what the phone keeps. */
  function phone(files: Record<string, string>) {
    const on: Record<string, (event: object) => void> = {};
    const kept = new Map<string, Response>();
    const network = { up: true, slow: false, files };
    const path = (request: string | { url: string }) => new URL(typeof request === 'string' ? request : request.url, 'https://cacho.test').pathname;
    const cache = {
      match: (request: string | { url: string }) => Promise.resolve(kept.get(path(request))?.clone()),
      put: (request: string, response: Response) => Promise.resolve(kept.set(path(request), response)),
      delete: (request: string) => Promise.resolve(kept.delete(path(request))),
      keys: () => Promise.resolve([...kept.keys()].map((key) => ({ url: `https://cacho.test${key}` }))),
    };
    const fetchFile = async (request: string | { url: string }) => {
      if (!network.up) throw new TypeError('offline');
      if (network.slow) await new Promise((resolve) => setTimeout(resolve, 60_000));
      const file = network.files[path(request)];
      return new Response(file ?? network.files['/'], { headers: { 'Content-Type': file === undefined || path(request) === '/' ? 'text/html' : 'text/plain' } });
    };
    const self = { addEventListener: (name: string, listener: (event: object) => void) => (on[name] = listener), skipWaiting: () => undefined, location: { origin: 'https://cacho.test' } };
    // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call
    new Function('self', 'fetch', 'caches', code)(self, fetchFile, { open: () => Promise.resolve(cache), match: cache.match });
    const send = async (name: string, event: object = {}) => {
      const work: Promise<unknown>[] = [];
      let answer: Promise<Response> | undefined;
      on[name]?.({ ...event, waitUntil: (promise: Promise<unknown>) => work.push(promise), respondWith: (promise: Promise<Response>) => (answer = promise) });
      const text = await (await answer)?.text();
      if (!network.slow) await Promise.all(work);
      return text;
    };
    const open = (url: string, mode = 'navigate', method = 'GET') => send('fetch', { request: { url: `https://cacho.test${url}`, mode, method } });
    return { kept, network, send, open };
  }

  it('opens every page, with every file, after one visit', async () => {
    const app = phone(published);
    await app.send('install');
    expect([...app.kept.keys()].sort()).toEqual(Object.keys(published).sort());
    app.network.up = false;
    expect(await app.open('/settings/water')).toBe(html);
    expect(await app.open('/assets/Progress-C.js', 'cors')).toBe('');
  });

  it('shows a new version at once, and keeps only that one', async () => {
    const app = phone(published);
    await app.send('install');
    const newer = '<script src="/assets/index-E.js"></script>';
    app.network.files = { ...published, '/': newer, '/assets/index-E.js': '' };
    expect(await app.open('/')).toBe(newer);
    expect([...app.kept.keys()].filter((name) => name.startsWith('/assets/'))).toEqual(['/assets/index-E.js']);
  });

  it('keeps the old version when the new one did not arrive whole', async () => {
    const app = phone(published);
    await app.send('install');
    app.network.files = { ...published, '/': '<script src="/assets/gone.js"></script>' };
    await app.open('/');
    app.network.up = false;
    expect(await app.open('/')).toBe(html);
  });

  it('does not wait for a slow connection, and leaves data alone', async () => {
    vi.useFakeTimers();
    const app = phone(published);
    await app.send('install');
    app.network.slow = true;
    const page = app.open('/');
    await vi.advanceTimersByTimeAsync(3000);
    expect(await page).toBe(html);
    vi.useRealTimers();
    expect(await app.open('/api/data', 'cors')).toBeUndefined();
    expect([...app.kept.keys()].some((name) => name.startsWith('/api'))).toBe(false);
  });
});
