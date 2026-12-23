// Web Push: message encryption (RFC 8291) and server identification (RFC 8292).

/** A phone, as the browser describes it. */
export interface Subscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

type Bytes = Uint8Array<ArrayBuffer>;

const utf8 = (text: string): Bytes => new Uint8Array(new TextEncoder().encode(text));

export const fromBase64Url = (text: string): Bytes =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0));

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

function concat(...parts: Uint8Array[]): Bytes {
  const all = new Uint8Array(parts.reduce((length, part) => length + part.length, 0));
  let at = 0;
  for (const part of parts) {
    all.set(part, at);
    at += part.length;
  }
  return all;
}

async function hkdf(salt: Bytes, secret: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

/** Only the services that browsers use, so nobody can make the server call another address. */
const SERVICES = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

export function readSubscription(value: unknown): Subscription | undefined {
  const { endpoint, keys } = (value ?? {}) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  const { p256dh, auth } = keys ?? {};
  if (typeof endpoint !== 'string' || typeof p256dh !== 'string' || typeof auth !== 'string' || endpoint.length > 2000) return undefined;
  try {
    const url = new URL(endpoint);
    const known = url.protocol === 'https:' && url.port === '' && SERVICES.test(url.hostname);
    return known && fromBase64Url(p256dh).length === 65 && fromBase64Url(auth).length === 16 ? { endpoint, p256dh, auth } : undefined;
  } catch {
    return undefined;
  }
}

const readKey = (privateKey: string) => JSON.parse(privateKey) as JsonWebKey & { x: string; y: string };

/** What the browser needs to accept messages from this server only. */
export function publicKey(privateKey: string) {
  const { x, y } = readKey(privateKey);
  return toBase64Url(concat(Uint8Array.of(4), fromBase64Url(x), fromBase64Url(y)));
}

async function encrypt({ p256dh, auth }: Subscription, text: string) {
  const curve = { name: 'ECDH', namedCurve: 'P-256' };
  const theirs = fromBase64Url(p256dh);
  const pair = (await crypto.subtle.generateKey(curve, true, ['deriveBits'])) as CryptoKeyPair;
  const ours = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer);
  const theirKey = await crypto.subtle.importKey('raw', theirs, curve, false, []);
  // Cloudflare's types call this option `$public`. The standard name is the one that works.
  const agreement = { name: 'ECDH', public: theirKey } as unknown as SubtleCryptoDeriveKeyAlgorithm;
  const shared = new Uint8Array(await crypto.subtle.deriveBits(agreement, pair.privateKey, 256));

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const secret = await hkdf(fromBase64Url(auth), shared, concat(utf8('WebPush: info\0'), theirs, ours), 32);
  const contentKey = await hkdf(salt, secret, utf8('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, secret, utf8('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', contentKey, 'AES-GCM', false, ['encrypt']);
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, concat(utf8(text), Uint8Array.of(2)));
  const recordSize = Uint8Array.of(0, 0, 16, 0); // 4096
  return concat(salt, recordSize, Uint8Array.of(ours.length), ours, new Uint8Array(sealed));
}

async function authorization(endpoint: string, privateKey: string, contact: string) {
  const part = (value: object) => toBase64Url(utf8(JSON.stringify(value)));
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: contact };
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part(claims)}`;
  const key = await crypto.subtle.importKey('jwk', readKey(privateKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8(unsigned));
  return `vapid t=${unsigned}.${toBase64Url(new Uint8Array(signature))}, k=${publicKey(privateKey)}`;
}

interface PushOptions {
  privateKey: string;
  /** The address of the app, so a push service knows who is sending. */
  contact: string;
  /** Seconds to keep trying while the phone is offline. */
  keepFor: number;
}

/** Returns what the push service answered, or 0 when it could not be reached. */
export async function sendPush(phone: Subscription, message: object, { privateKey, contact, keepFor }: PushOptions) {
  const headers = {
    Authorization: await authorization(phone.endpoint, privateKey, contact),
    'Content-Encoding': 'aes128gcm',
    'Content-Type': 'application/octet-stream',
    TTL: String(keepFor),
    Urgency: 'high',
  };
  const body = await encrypt(phone, JSON.stringify(message));
  try {
    const response = await fetch(phone.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10_000), headers, body });
    await response.body?.cancel();
    return response.status;
  } catch {
    return 0;
  }
}
