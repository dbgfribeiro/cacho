import type { Equipment } from '../data/equipment';
import type { AppData, Learned } from '../data/types';
import type { Language } from '../i18n';
import { upgrade } from '../data/upgrade';

export interface Saved {
  email: string;
  /** 0 before the first save. */
  version: number;
  data: AppData | null;
}

/** The server answered, but not with what was asked for. Without a connection, fetch throws its own error. */
export class ApiError extends Error {
  readonly status: number;
  /** What the server has, when another phone saved first (409). */
  readonly current?: Saved;

  constructor(status: number, current?: Saved) {
    super(`The server answered ${String(status)}`);
    this.status = status;
    this.current = current;
  }
}

const read = async (response: Response) => {
  const saved = (await response.json()) as Saved;
  return { ...saved, data: saved.data && upgrade(saved.data) };
};

async function call(method: string, path: string, body?: unknown, keepalive = false) {
  const response = await fetch(`/api/${path}`, {
    method,
    keepalive,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new ApiError(response.status, response.status === 409 ? await read(response) : undefined);
  return response;
}

/** Only the server on your computer returns the code. The published one emails it and returns nothing. */
export async function requestCode(email: string, language: Language) {
  const response = await call('POST', 'session/code', { email, language });
  return response.status === 200 ? ((await response.json()) as { localCode: string }).localCode : undefined;
}
export const signIn = (email: string, code: string) => call('POST', 'session', { email, code });
export const signOut = () => call('DELETE', 'session');
/** Everything the server keeps about the person. */
export const exportAccount = async () => (await call('GET', 'account')).json() as Promise<object>;
export const deleteAccount = () => call('DELETE', 'account');
export const load = async () => read(await call('GET', 'data'));

/** What to make with these foods and this equipment, from the AI on the server. */
export const askForIdeas = async (foods: readonly string[], equipment: readonly Equipment[]) =>
  (await call('POST', 'ideas', { foods, equipment })).json() as Promise<Learned>;

/** The key this phone needs to accept reminders from Cacho only. */
export const phoneKey = async () => ((await (await call('GET', 'phone')).json()) as { key: string }).key;
export const savePhone = (subscription: PushSubscription, timeZone: string, language: Language) =>
  call('PUT', 'phone', { subscription, timeZone, language });
export const removePhone = (endpoint: string) => call('DELETE', 'phone', { endpoint });
export const testReminder = (endpoint: string) => call('POST', 'phone/test', { endpoint });

/** When the key of the widget was created. Nothing when there is none. */
export const widgetKeyDate = async () => ((await (await call('GET', 'widget/key')).json()) as { createdAt?: number }).createdAt;
/** The key before it stops working. */
export const createWidgetKey = async () => (await call('POST', 'widget/key')).json() as Promise<{ key: string; createdAt: number }>;
export const removeWidgetKey = () => call('DELETE', 'widget/key');

/** Returns the new version. With `leaving`, the request goes on after the app closes. */
export async function save(data: AppData, version: number, leaving = false) {
  const response = await call('PUT', 'data', { data, version }, leaving);
  return ((await response.json()) as { version: number }).version;
}
