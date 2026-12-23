import { useSyncExternalStore } from 'react';
import { currentLanguage } from '../i18n';
import { phoneKey, removePhone, savePhone, testReminder } from './api';

/**
 * `install`: an iPhone where Cacho is open in Safari and not from the Home Screen.
 * `blocked`: the person did not allow notifications, and only the phone's settings can change that.
 */
export type ReminderStatus = 'checking' | 'unsupported' | 'install' | 'blocked' | 'off' | 'on';

let status: ReminderStatus = 'checking';
const listeners = new Set<() => void>();
function setStatus(next: ReminderStatus) {
  status = next;
  for (const listener of listeners) listener();
}
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const useReminders = () => useSyncExternalStore(subscribe, () => status);

const isSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const isPhoneFromApple = () => /iPhone|iPad/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);
const isInstalled = () => matchMedia('(display-mode: standalone)').matches;

async function register() {
  await navigator.serviceWorker.register('/sw.js');
  return navigator.serviceWorker.ready;
}
const current = async () => (await register()).pushManager.getSubscription();
const tellServer = (phone: PushSubscription) =>
  savePhone(phone, Intl.DateTimeFormat().resolvedOptions().timeZone, currentLanguage());

/** Finds out whether reminders are on here, and keeps the server up to date with this phone. */
export async function checkReminders() {
  if (isPhoneFromApple() && !isInstalled()) {
    setStatus('install');
    return;
  }
  if (!isSupported()) {
    setStatus('unsupported');
    return;
  }
  if (Notification.permission === 'denied') {
    setStatus('blocked');
    return;
  }
  try {
    const phone = await current();
    setStatus(phone ? 'on' : 'off');
    if (phone) await tellServer(phone);
  } catch {
    // Without a connection the server keeps what it had. The next check tries again.
    if (status === 'checking') setStatus('off');
  }
}

/** Call it straight from a tap. Otherwise the iPhone does not ask for permission. Returns whether they are on. */
export async function turnOnReminders() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    setStatus(permission === 'denied' ? 'blocked' : 'off');
    return false;
  }
  const [{ pushManager }, key] = await Promise.all([register(), phoneKey()]);
  const applicationServerKey = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));
  const phone = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
  try {
    await tellServer(phone);
  } catch (error) {
    await phone.unsubscribe();
    throw error;
  }
  setStatus('on');
  return true;
}

export async function turnOffReminders() {
  const phone = await current();
  if (phone) {
    await removePhone(phone.endpoint);
    await phone.unsubscribe();
  }
  setStatus('off');
}

/** After the account is gone. The server already forgot this phone. */
export async function forgetPhone() {
  try {
    await (await current())?.unsubscribe();
  } catch {
    // Without support there is nothing to forget.
  }
  setStatus('checking');
  void checkReminders();
}

export async function sendTestReminder() {
  const phone = await current();
  if (!phone) {
    setStatus('off');
    throw new Error('Reminders are off');
  }
  await testReminder(phone.endpoint);
}

/** Calls back with the address to open when the person taps a reminder while the app is open. */
export function onReminderOpened(open: (url: string) => void) {
  if (!('serviceWorker' in navigator)) return undefined;
  const listen = ({ data }: MessageEvent<{ open?: unknown } | null>) => {
    if (typeof data?.open === 'string') open(data.open);
  };
  navigator.serviceWorker.addEventListener('message', listen);
  return () => {
    navigator.serviceWorker.removeEventListener('message', listen);
  };
}
