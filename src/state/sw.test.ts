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
