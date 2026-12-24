import { createDecipheriv, createECDH, createPublicKey, hkdfSync, verify } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { sampleData } from '../src/data/sample';
import { reducer, type Action } from '../src/state/reducer';
import { requestCode, signIn } from './auth';
import worker from './index';
import { fromBase64Url } from './push';
import { sendDue } from './reminders';

const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
const jwk = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey;
const proxy = await getPlatformProxy<Env>({ persist: false, remoteBindings: false });
const env: Env = { DB: proxy.env.DB, ALLOWED_EMAILS: 'ana@example.com, rui@example.com', VAPID_JWK: JSON.stringify(jwk) };
const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
const problems = vi.spyOn(console, 'error').mockImplementation(() => undefined);

const phone = createECDH('prime256v1');
phone.generateKeys();
const endpoint = 'https://web.push.apple.com/ana';
const keys = { p256dh: phone.getPublicKey('base64url'), auth: 'AAECAwQFBgcICQoLDA0ODw' };

const utf8 = (text: string) => new TextEncoder().encode(text);
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
const join = (...parts: Uint8Array[]) => Uint8Array.from(parts.flatMap((part) => [...part]));

/** Decrypts with Node's own tools, as the phone would. */
function decrypt(body: Uint8Array) {
  const [salt, sender, sealed] = [body.slice(0, 16), body.slice(21, 86), body.slice(86)];
  const derive = (from: Uint8Array, key: Uint8Array, info: Uint8Array, length: number) => new Uint8Array(hkdfSync('sha256', key, from, info, length));
  const agreed = phone.computeSecret(sender) as Uint8Array;
  const shared = derive(fromBase64Url(keys.auth), agreed, join(utf8('WebPush: info\0'), fromBase64Url(keys.p256dh), sender), 32);
  const contentKey = derive(salt, shared, utf8('Content-Encoding: aes128gcm\0'), 16);
  const cipher = createDecipheriv('aes-128-gcm', contentKey, derive(salt, shared, utf8('Content-Encoding: nonce\0'), 12));
  cipher.setAuthTag(sealed.slice(-16));
  const opened = join(cipher.update(sealed.slice(0, -16)), cipher.final());
  return JSON.parse(text(opened.slice(0, -1))) as { id: string; title: string; body: string; url: string };
}

let answers: number[] = [];
const push = vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.resolve(new Response(null, { status: answers.shift() ?? 201 })));
const sent = () => push.mock.calls.map(([, init]) => decrypt(init?.body as Uint8Array));

const call = async (method: string, path: string, cookie: string, body?: unknown) =>
  worker.fetch(
    new Request(`http://localhost${path}`, { method, headers: { Cookie: cookie }, body: body === undefined ? undefined : JSON.stringify(body) }),
    env,
  );

async function enter(email = 'ana@example.com') {
  await requestCode(env, email);
  const token = await signIn(env, email, /\d{6}/.exec(String(log.mock.lastCall?.[0]))?.[0] ?? '');
  return `session=${token ?? ''}`;
}
const details = { subscription: { endpoint, keys }, timeZone: 'Europe/Lisbon', language: 'en' };
const today = '2026-12-23';
const at = (time: string, day = today) => Date.parse(`${day}T${time}Z`);

/** Signs in, saves the data and turns reminders on. Nothing has been eaten yet. */
async function start(actions: Action[] = [], changes: object = {}) {
  const cookie = await enter();
  const sample = sampleData(today);
  const data = actions.reduce(reducer, { ...sample, snacks: sample.snacks.map((snack) => ({ ...snack, eaten: false })) });
  expect((await call('PUT', '/api/data', cookie, { data, version: 0 })).status).toBe(200);
  expect((await call('PUT', '/api/phone', cookie, { ...details, ...changes })).status).toBe(204);
  await env.DB.prepare('UPDATE phones SET created_at = 0').run();
  return cookie;
}

beforeAll(async () => {
  const sql = readdirSync('worker/migrations').sort().map((file) => readFileSync(`worker/migrations/${file}`, 'utf8')).join('').replace(/--.*$/gm, '');
  for (const statement of sql.split(';').filter((part) => part.trim())) await env.DB.prepare(statement).run();
});
beforeEach(async () => {
  answers = [];
  push.mockClear();
  problems.mockClear();
  await env.DB.batch(['app_data', 'sessions', 'users', 'codes'].map((table) => env.DB.prepare(`DELETE FROM ${table}`)));
});
afterAll(async () => {
  push.mockRestore();
  await proxy.dispose();
});

describe('reminders', () => {
  it('go out at the time of the snack, once, with what Today suggests', async () => {
    await start();
    await sendDue(env, at('10:29:59'));
    expect(push).not.toHaveBeenCalled();
    await Promise.all([sendDue(env, at('10:30:01')), sendDue(env, at('10:30:02'))]);
    await sendDue(env, at('10:31:01'));
    expect(sent()).toEqual([
      { id: expect.any(String) as string, title: 'Time for your morning snack', body: 'Banana and peanuts', url: '/snacks/morning' },
    ]);
    await sendDue(env, at('16:30:00'));
    // The morning one was not logged, so this one comes with a small extra.
    expect(sent()[1]).toMatchObject({ body: 'Banana and peanuts. Small extra: Milk', url: '/snacks/afternoon' });
  });

  it('suggest something else in the afternoon than what was eaten in the morning', async () => {
    await start([{ type: 'eat', snackId: 'morning', idea: { id: 'Bananas + Peanuts', foods: ['Bananas', 'Peanuts'] } }]);
    await sendDue(env, at('16:30:00'));
    expect(sent()).toHaveLength(1);
    expect(sent()[0]?.body).not.toContain('Banana and peanuts');
  });

  it('go out for the night snack, apart from the question about training', async () => {
    await start([{ type: 'setNightSnack', on: true }, { type: 'eat', snackId: 'afternoon' }]);
    await sendDue(env, at('21:00:00'));
    await sendDue(env, at('22:00:00'));
    expect(sent().map(({ title, url }) => [title, url])).toEqual([['Training tomorrow?', '/'], ['Time for your evening snack', '/snacks/night']]);
  });

  it('are signed for the service of the phone', async () => {
    await start();
    await sendDue(env, at('10:30:00'));
    const [url, init] = push.mock.calls[0] ?? [];
    expect(url).toBe(endpoint);
    const [, token = '', key] = /^vapid t=(\S+), k=(\S+)$/.exec(new Headers(init?.headers).get('Authorization') ?? '') ?? [];
    const [header = '', claims = '', signature = ''] = token.split('.');
    expect(JSON.parse(text(fromBase64Url(claims)))).toMatchObject({ aud: 'https://web.push.apple.com', sub: 'http://localhost' });
    const signer = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y }, format: 'jwk' });
    expect(verify('sha256', utf8(`${header}.${claims}`), { key: signer, dsaEncoding: 'ieee-p1363' }, fromBase64Url(signature))).toBe(true);
    const cookie = await enter('rui@example.com');
    expect(await (await call('GET', '/api/phone', cookie)).json()).toEqual({ key });
  });

  it('come again at the time the person asked for, and stop once it is eaten', async () => {
    const cookie = await start([{ type: 'moveSnack', snackId: 'morning', to: '10:50' }]);
    await sendDue(env, at('10:30:00'));
    expect(push).not.toHaveBeenCalled();
    await sendDue(env, at('10:50:00'));
    expect(push).toHaveBeenCalledTimes(1);
    const eaten = reducer(sampleData(today), { type: 'eat', snackId: 'afternoon' });
    await call('PUT', '/api/data', cookie, { data: eaten, version: 1 });
    await sendDue(env, at('16:30:00'));
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('start again the next day, from the favourite space, even if the app was not opened', async () => {
    await start([{ type: 'eat', snackId: 'morning' }, { type: 'chooseSpace', id: 'home' }]);
    await sendDue(env, at('10:30:00', '2026-12-24'));
    expect(sent()[0]?.body).toBe('Banana and peanuts');
  });

  it('use the clock and language of the phone, also in summer time', async () => {
    await start([], { language: 'pt' });
    await sendDue(env, at('10:30:00', '2027-07-01'));
    expect(push).not.toHaveBeenCalled();
    await sendDue(env, at('09:30:00', '2027-07-01'));
    expect(sent()[0]).toMatchObject({ title: 'Hora do lanche da manhã', body: 'Banana e peanuts' });
  });

  it('suggest a shop when there is nothing left', async () => {
    await start([{ type: 'addSpace', id: 'gym', name: 'Gym' }, { type: 'chooseSpace', id: 'gym' }]);
    await sendDue(env, at('10:30:00'));
    expect(sent()[0]?.body).toBe('Something from a shop');
  });

  it('cover water at the chosen times, until the goal is reached', async () => {
    const cookie = await start([{ type: 'changeSettings', settings: { remindWater: true } }], { language: 'pt' });
    await sendDue(env, at('09:30:00'));
    expect(sent()[0]).toMatchObject({ title: 'Hora de beber água', body: 'Registaste 0,75 de 1,5 L hoje.', url: '/' });
    await sendDue(env, at('09:30:00', '2026-12-24'));
    expect(sent()[1]?.body).toBe('Começa com um copo.');
    const own = reducer(sampleData(today), { type: 'changeSettings', settings: { remindWater: true, waterTimes: ['12:10'] } });
    await call('PUT', '/api/data', cookie, { data: own, version: 1 });
    await sendDue(env, at('15:00:00'));
    expect(push).toHaveBeenCalledTimes(2);
    const enough = reducer(own, { type: 'drink', drink: { kind: 'bottle', ml: 750 } });
    await call('PUT', '/api/data', cookie, { data: enough, version: 2 });
    await sendDue(env, at('12:10:00'));
    expect(push).toHaveBeenCalledTimes(2);
    await sendDue(env, at('12:10:00', '2026-12-24'));
    expect(push).toHaveBeenCalledTimes(3);
  });

  it('ask in the evening about training, until there is an answer', async () => {
    const cookie = await start([], { language: 'pt' });
    await sendDue(env, at('20:59:00'));
    expect(push).not.toHaveBeenCalled();
    await sendDue(env, at('21:00:00'));
    expect(sent()[0]).toMatchObject({ title: 'Vais treinar amanhã?', url: '/' });
    const answered = reducer(sampleData(today), { type: 'planWorkout', date: '2026-12-24' });
    await call('PUT', '/api/data', cookie, { data: answered, version: 1 });
    await sendDue(env, at('21:01:00'));
    expect(push).toHaveBeenCalledTimes(1);
    const off = reducer(sampleData(today), { type: 'changeSettings', settings: { askEvening: false } });
    await call('PUT', '/api/data', cookie, { data: off, version: 2 });
    await sendDue(env, at('21:00:00', '2026-12-24'));
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('suggest food an hour before a planned workout, unless a snack is close enough', async () => {
    const cookie = await start([{ type: 'planWorkout', date: '2026-12-24', time: '19:00' }]);
    await sendDue(env, at('18:00:00', '2026-12-24'));
    expect(sent()[0]).toMatchObject({ title: 'Eat before your workout at 19:00', body: 'Banana and granola bar', url: '/snacks/before' });
    const close = reducer(sampleData(today), { type: 'planWorkout', date: '2026-12-24', time: '18:15' });
    await call('PUT', '/api/data', cookie, { data: close, version: 1 });
    await sendDue(env, at('17:15:00', '2026-12-24'));
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('try again for a few minutes when they fail', async () => {
    await start();
    answers = [500, 201];
    for (const time of ['10:30:00', '10:31:00', '10:32:00']) await sendDue(env, at(time));
    expect(push).toHaveBeenCalledTimes(2);
    expect(sent()[1]?.id).toBe(sent()[0]?.id);
    await sendDue(env, at('16:36:00'));
    expect(push).toHaveBeenCalledTimes(2);
  });

  it('stop for a phone that is gone, signed out or no longer allowed', async () => {
    const cookie = await start();
    await sendDue({ ...env, ALLOWED_EMAILS: '' }, at('10:30:00'));
    expect(push).not.toHaveBeenCalled();
    const phones = async () => (await env.DB.prepare('SELECT COUNT(*) AS n FROM phones').first<{ n: number }>())?.n;
    answers = [410];
    await sendDue(env, at('10:30:00'));
    expect(await phones()).toBe(0);
    await call('PUT', '/api/phone', cookie, details);
    expect(await phones()).toBe(1);
    await call('DELETE', '/api/session', cookie);
    expect(await phones()).toBe(0);
  });

  it('record when the phone got them', async () => {
    const cookie = await start();
    await sendDue(env, at('10:30:00'));
    const id = sent()[0]?.id;
    expect((await call('POST', '/api/reminders/received', '', { id })).status).toBe(204);
    const row = await env.DB.prepare('SELECT status, received_at FROM reminders WHERE id = ?').bind(id).first();
    expect(row).toMatchObject({ status: 201, received_at: expect.any(Number) as number });
    expect((await call('POST', '/api/phone/test', cookie, { endpoint })).status).toBe(204);
    expect(sent()[1]?.title).toBe('Reminders are working');
  });
});

describe('phones', () => {
  it('need a known service, a real time zone and an account', async () => {
    const cookie = await enter();
    const save = async (changes: object, who = cookie) => (await call('PUT', '/api/phone', who, { ...details, ...changes })).status;
    const from = (address: string) => save({ subscription: { endpoint: address, keys } });
    expect(await save({}, '')).toBe(401);
    expect(await save({ timeZone: 'Nowhere/Here' })).toBe(400);
    expect(await save({ timeZone: undefined })).toBe(400);
    for (const address of ['https://example.com/x', 'http://web.push.apple.com/x', 'https://web.push.apple.com.example.com/x', 'https://notpush.apple.com/x', 'x'])
      expect([address, await from(address)]).toEqual([address, 400]);
    expect(await save({ subscription: { endpoint, keys: { ...keys, auth: 'x' } } })).toBe(400);
  });

  it('belong to the last person who turned reminders on, and nobody else can remove them', async () => {
    const ana = await start();
    const rui = await enter('rui@example.com');
    const owner = async () => (await env.DB.prepare('SELECT email FROM phones JOIN users ON users.id = user_id').first<{ email: string }>())?.email;
    await call('DELETE', '/api/phone', rui, { endpoint });
    expect((await call('POST', '/api/phone/test', rui, { endpoint })).status).toBe(502);
    expect(await owner()).toBe('ana@example.com');
    await call('PUT', '/api/phone', rui, details);
    expect(await owner()).toBe('rui@example.com');
    await call('DELETE', '/api/phone', rui, { endpoint });
    expect(await owner()).toBeUndefined();
    expect((await call('GET', '/api/data', ana)).status).toBe(200);
  });
});
