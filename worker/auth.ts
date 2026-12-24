import { sendCode, type Language } from './email';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const CODE_LIFE = 10 * MINUTE;
const CODES_AN_HOUR = 5;
const TRIES = 5;
const SESSION_DAYS = 365;

export interface User {
  id: number;
  email: string;
}

export const cleanEmail = (value: unknown) => {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : undefined;
};

/** The server on a developer's computer: any email can sign in, and the app fills in the code. Never true when published. */
const isLocal = (env: Env) => import.meta.env.DEV && env.ALLOWED_EMAILS === undefined;

export function mayUse(env: Env, email: string) {
  return isLocal(env) || (env.ALLOWED_EMAILS ?? '').split(',').some((allowed) => allowed.trim().toLowerCase() === email);
}

const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
export const hash = async (text: string) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));

/** A secret that nobody can guess. */
export const newToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));

/** Six digits, each number equally likely. */
function newCode() {
  const limit = 4_294_000_000; // The largest multiple of a million that fits in 32 bits.
  for (;;) {
    const [number = limit] = crypto.getRandomValues(new Uint32Array(1));
    if (number < limit) return String(number % 1_000_000).padStart(6, '0');
  }
}

/** Emails a code. Does nothing for emails that cannot use the app, so the answer does not reveal who can. */
export async function requestCode(env: Env, email: string, now = Date.now(), language: Language = 'en'): Promise<'ok' | 'too-many' | { localCode: string }> {
  if (!mayUse(env, email)) return 'ok';
  const last = await env.DB.prepare('SELECT sent_at, hour_start, hour_count FROM codes WHERE email = ?')
    .bind(email)
    .first<{ sent_at: number; hour_start: number; hour_count: number }>();
  // A second tap within a minute: the first code still works.
  if (last && now - last.sent_at < MINUTE && !isLocal(env)) return 'ok';
  const sameHour = last !== null && now - last.hour_start < HOUR;
  if (sameHour && last.hour_count >= CODES_AN_HOUR && !isLocal(env)) return 'too-many';

  const code = newCode();
  await sendCode(env, email, code, language);
  await env.DB.prepare(
    `INSERT INTO codes (email, code_hash, expires_at, tries, sent_at, hour_start, hour_count) VALUES (?1, ?2, ?3, 0, ?4, ?5, ?6)
     ON CONFLICT (email) DO UPDATE SET code_hash = ?2, expires_at = ?3, tries = 0, sent_at = ?4, hour_start = ?5, hour_count = ?6`,
  )
    .bind(email, await hash(`${email}:${code}`), now + CODE_LIFE, now, sameHour ? last.hour_start : now, sameHour ? last.hour_count + 1 : 1)
    .run();
  return isLocal(env) ? { localCode: code } : 'ok';
}

/** Returns a session token when the code is right. A code works once. */
export async function signIn(env: Env, email: string, code: string, now = Date.now()) {
  // Counts the try before checking it, so parallel guesses cannot get past the limit.
  const row = await env.DB.prepare(
    'UPDATE codes SET tries = tries + 1 WHERE email = ? AND tries < ? AND expires_at > ? RETURNING code_hash',
  )
    .bind(email, TRIES, now)
    .first<{ code_hash: string }>();
  const codeHash = await hash(`${email}:${code}`);
  if (row?.code_hash !== codeHash || !mayUse(env, email)) return undefined;

  const used = await env.DB.prepare('UPDATE codes SET expires_at = 0 WHERE email = ? AND code_hash = ? AND expires_at > 0 RETURNING email')
    .bind(email, codeHash)
    .first();
  if (!used) return undefined;

  await env.DB.prepare('INSERT INTO users (email, created_at) VALUES (?, ?) ON CONFLICT (email) DO NOTHING').bind(email, now).run();
  const token = newToken();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(now),
    env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) SELECT ?, id, ? FROM users WHERE email = ?').bind(
      await hash(token),
      now + SESSION_DAYS * 24 * HOUR,
      email,
    ),
  ]);
  return token;
}

const readToken = (request: Request) => /(?:^|;\s*)session=([0-9a-f]{64})(?:;|$)/.exec(request.headers.get('Cookie') ?? '')?.[1];

/** Which session a request belongs to, as it is stored. */
export const sessionHash = (request: Request) => hash(readToken(request) ?? '');

export async function currentUser(env: Env, request: Request, now = Date.now()) {
  const token = readToken(request);
  if (!token) return undefined;
  const user = await env.DB.prepare(
    'SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.user_id WHERE token_hash = ? AND expires_at > ?',
  )
    .bind(await hash(token), now)
    .first<User>();
  // Taking an email off the list also ends its sessions.
  return user && mayUse(env, user.email) ? user : undefined;
}

export async function signOut(env: Env, request: Request) {
  const token = readToken(request);
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await hash(token)).run();
}

/** Scripts on the page cannot read the cookie. Leave the token out to delete it. */
export const sessionCookie = (token?: string) =>
  [
    `session=${token ?? ''}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${String(token ? SESSION_DAYS * 24 * 60 * 60 : 0)}`,
    // Safari refuses secure cookies on http://localhost.
    ...(import.meta.env.DEV ? [] : ['Secure']),
  ].join('; ');
