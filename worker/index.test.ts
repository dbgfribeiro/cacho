import { readdirSync, readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { requestCode, signIn } from './auth';
import worker from './index';

const proxy = await getPlatformProxy<Env>({ persist: false });
const env: Env = { DB: proxy.env.DB, ALLOWED_EMAILS: 'ana@example.com, rui@example.com' };
const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
const lastCode = () => /\d{6}/.exec(String(log.mock.lastCall?.[0]))?.[0] ?? '';

const call = async (method: string, path: string, { body, cookie, origin }: { body?: unknown; cookie?: string; origin?: string } = {}) => {
  const headers = new Headers();
  if (cookie) headers.set('Cookie', cookie);
  if (origin) headers.set('Origin', origin);
  const request = new Request(`http://localhost${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return worker.fetch(request as Parameters<typeof worker.fetch>[0], env);
};

async function enter(email: string) {
  await call('POST', '/api/session/code', { body: { email } });
  const response = await call('POST', '/api/session', { body: { email, code: lastCode() } });
  expect(response.status).toBe(204);
  return response.headers.get('Set-Cookie')?.split(';')[0] ?? '';
}

beforeAll(async () => {
  const sql = readdirSync('worker/migrations').sort().map((file) => readFileSync(`worker/migrations/${file}`, 'utf8')).join('').replace(/--.*$/gm, '');
  for (const statement of sql.split(';').filter((part) => part.trim())) await env.DB.prepare(statement).run();
});
beforeEach(async () => {
  log.mockClear();
  await env.DB.batch(['app_data', 'sessions', 'users', 'codes'].map((table) => env.DB.prepare(`DELETE FROM ${table}`)));
});
afterAll(() => proxy.dispose());

describe('signing in', () => {
  it('needs the code from the email, and the code works once', async () => {
    const cookie = await enter(' Ana@Example.com ');
    expect((await call('GET', '/api/data', { cookie })).status).toBe(200);
    expect((await call('GET', '/api/data')).status).toBe(401);
    expect((await call('POST', '/api/session', { body: { email: 'ana@example.com', code: lastCode() } })).status).toBe(401);
  });

  it('gives the same answer for an email that cannot use the app, and sends nothing', async () => {
    expect((await call('POST', '/api/session/code', { body: { email: 'eva@example.com' } })).status).toBe(204);
    expect(log).not.toHaveBeenCalled();
  });

  it('shows the code only on a local server without a list of emails', async () => {
    const response = await call('POST', '/api/session/code', { body: { email: 'ana@example.com' } });
    expect([response.status, await response.text()]).toEqual([204, '']);
    expect(await requestCode({ DB: env.DB }, 'eva@example.com')).toEqual({ localCode: lastCode() });
    vi.stubEnv('DEV', false);
    expect(await requestCode({ DB: env.DB }, 'rui@example.com')).toBe('ok');
    expect(log).toHaveBeenCalledTimes(2);
    vi.unstubAllEnvs();
  });

  it('writes the email in the language of the app', async () => {
    const send = vi.spyOn(globalThis, 'fetch').mockImplementation(() => Promise.resolve(new Response('{}')));
    const withResend = { ...env, RESEND_API_KEY: 'test' };
    await requestCode(withResend, 'ana@example.com', Date.now(), 'pt');
    await requestCode(withResend, 'rui@example.com');
    const subjects = send.mock.calls.map(([, init]) => (JSON.parse(init?.body as string) as { subject: string }).subject.slice(7));
    send.mockRestore();
    expect(subjects).toEqual(['é o teu código do Cacho', 'is your Cacho code']);
  });

  it('stops after 5 wrong codes', async () => {
    await requestCode(env, 'ana@example.com');
    const right = lastCode();
    const wrong = right === '000000' ? '000001' : '000000';
    for (let i = 0; i < 5; i++) expect(await signIn(env, 'ana@example.com', wrong)).toBeUndefined();
    expect(await signIn(env, 'ana@example.com', right)).toBeUndefined();
  });

  it('refuses a code after 10 minutes', async () => {
    const now = Date.now();
    await requestCode(env, 'ana@example.com', now);
    expect(await signIn(env, 'ana@example.com', lastCode(), now + 600_000)).toBeUndefined();
  });

  it('sends one code a minute and 5 an hour', async () => {
    const now = Date.now();
    await requestCode(env, 'ana@example.com', now);
    await requestCode(env, 'ana@example.com', now + 30_000);
    expect(log).toHaveBeenCalledTimes(1);
    for (let i = 1; i < 5; i++) await requestCode(env, 'ana@example.com', now + i * 60_000);
    expect(await requestCode(env, 'ana@example.com', now + 300_000)).toBe('too-many');
    expect(await requestCode(env, 'ana@example.com', now + 3_600_000)).toBe('ok');
  });

  it('signs out, and ends when the email is taken off the list', async () => {
    const cookie = await enter('ana@example.com');
    const removed = await worker.fetch(
      new Request('http://localhost/api/data', { headers: { Cookie: cookie } }),
      { ...env, ALLOWED_EMAILS: '' },
    );
    expect(removed.status).toBe(401);
    await call('DELETE', '/api/session', { cookie });
    expect((await call('GET', '/api/data', { cookie })).status).toBe(401);
  });

  it('refuses changes that come from another website', async () => {
    const cookie = await enter('ana@example.com');
    const body = { data: {}, version: 0 };
    expect((await call('PUT', '/api/data', { cookie, body, origin: 'https://other.example' })).status).toBe(403);
    expect((await call('PUT', '/api/data', { cookie, body, origin: 'http://localhost' })).status).toBe(200);
  });
});

describe('saved data', () => {
  it("keeps each person's data apart", async () => {
    const ana = await enter('ana@example.com');
    const rui = await enter('rui@example.com');
    await call('PUT', '/api/data', { cookie: ana, body: { data: { glasses: 3 }, version: 0 } });
    expect(await (await call('GET', '/api/data', { cookie: ana })).json()).toEqual({ email: 'ana@example.com', version: 1, data: { glasses: 3 } });
    expect(await (await call('GET', '/api/data', { cookie: rui })).json()).toEqual({ email: 'rui@example.com', version: 0, data: null });
  });

  it('does not save over a newer version', async () => {
    const cookie = await enter('ana@example.com');
    const save = (glasses: number, version: number) => call('PUT', '/api/data', { cookie, body: { data: { glasses }, version } });
    expect(await (await save(1, 0)).json()).toEqual({ version: 1 });
    expect(await (await save(2, 1)).json()).toEqual({ version: 2 });
    const late = await save(9, 1);
    expect(late.status).toBe(409);
    expect(await late.json()).toMatchObject({ version: 2, data: { glasses: 2 } });
    expect((await save(9, 0)).status).toBe(409);
  });

  it('refuses data it cannot read', async () => {
    const cookie = await enter('ana@example.com');
    for (const body of [{ version: 0 }, { data: [], version: 0 }, { data: {}, version: 'x' }, 'text'])
      expect((await call('PUT', '/api/data', { cookie, body })).status).toBe(400);
  });
});
