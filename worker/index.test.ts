import { readdirSync, readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { requestCode, signIn } from './auth';
import worker from './index';

const proxy = await getPlatformProxy<Env>({ persist: false, remoteBindings: false });
const env: Env = { DB: proxy.env.DB, ALLOWED_EMAILS: 'ana@example.com, rui@example.com' };
const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
const lastCode = () => /\d{6}/.exec(String(log.mock.lastCall?.[0]))?.[0] ?? '';

const call = async (method: string, path: string, { body, cookie, origin, key }: { body?: unknown; cookie?: string; origin?: string; key?: string } = {}) => {
  const headers = new Headers();
  if (cookie) headers.set('Cookie', cookie);
  if (origin) headers.set('Origin', origin);
  if (key) headers.set('Authorization', `Bearer ${key}`);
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

describe('privacy', () => {
  const routes = [
    ['GET', '/api/data'], ['PUT', '/api/data'], ['GET', '/api/account'], ['DELETE', '/api/account'],
    ['GET', '/api/phone'], ['PUT', '/api/phone'], ['DELETE', '/api/phone'], ['POST', '/api/phone/test'],
  ] as const;
  const save = (cookie: string, weight: number) => call('PUT', '/api/data', { cookie, body: { data: { weight }, version: 0 } });
  const read = async (cookie: string) => (await call('GET', '/api/data', { cookie })).json<{ email: string; data: unknown }>();

  it('needs a real session for everything that belongs to a person', async () => {
    const ana = await enter('ana@example.com');
    const made = [undefined, 'session=', `session=${'0'.repeat(64)}`, ana.slice(0, -1), `${ana.slice(0, -1)}g`, ana.replace('session', 'other'), "session=' OR 1=1 --"];
    for (const [method, path] of routes) {
      for (const cookie of made) {
        const response = await call(method, path, { cookie, body: method === 'GET' ? undefined : {} });
        expect([method, path, cookie, response.status, await response.text()]).toEqual([method, path, cookie, 401, '']);
      }
    }
    expect((await read(ana)).email).toBe('ana@example.com');
  });

  it('decides whose data it is only from the session', async () => {
    const ana = await enter('ana@example.com');
    const rui = await enter('rui@example.com');
    await save(ana, 60);
    const { results } = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind('ana@example.com').all<{ id: number }>();
    const claim = { user_id: results[0]?.id, userId: results[0]?.id, id: results[0]?.id, email: 'ana@example.com' };
    await call('PUT', '/api/data', { cookie: rui, body: { ...claim, data: { weight: 90 }, version: 0 } });
    const query = `?${new URLSearchParams({ email: claim.email, user_id: String(claim.user_id) }).toString()}`;
    expect(await (await call('GET', `/api/data${query}`, { cookie: rui })).json()).toMatchObject({ email: 'rui@example.com', data: { weight: 90 } });
    expect(await (await call('GET', `/api/account${query}`, { cookie: rui })).json()).toMatchObject({ email: 'rui@example.com', data: { weight: 90 } });
    expect((await read(ana)).data).toEqual({ weight: 60 });
    // A refused save shows the person's own data, never someone else's.
    expect(await (await save(rui, 91)).json()).toMatchObject({ email: 'rui@example.com', data: { weight: 90 } });
  });

  it('never lets a browser or a proxy keep an answer, and hides the session from scripts', async () => {
    const ana = await enter('ana@example.com');
    for (const path of ['/api/data', '/api/account']) expect((await call('GET', path, { cookie: ana })).headers.get('Cache-Control')).toBe('no-store');
    await call('POST', '/api/session/code', { body: { email: 'rui@example.com' } });
    vi.stubEnv('DEV', false);
    const request = new Request('https://localhost/api/session', { method: 'POST', body: JSON.stringify({ email: 'rui@example.com', code: lastCode() }) });
    const cookie = (await worker.fetch(request as Parameters<typeof worker.fetch>[0], env)).headers.get('Set-Cookie') ?? '';
    vi.unstubAllEnvs();
    for (const part of ['HttpOnly', 'Secure', 'SameSite=Lax']) expect(cookie).toContain(part);
  });

  it('downloads only what belongs to the person, without anything that opens the account', async () => {
    const ana = await enter('ana@example.com');
    const rui = await enter('rui@example.com');
    await save(ana, 60);
    await save(rui, 90);
    await env.DB.prepare(
      `INSERT INTO phones (user_id, session_hash, endpoint, p256dh, auth, origin, time_zone, language, created_at)
       SELECT user_id, token_hash, 'secret-' || user_id, 'secret', 'secret', 'x', 'Europe/Lisbon', 'pt', 1 FROM sessions`,
    ).run();
    await env.DB.prepare("INSERT INTO reminders (id, phone_id, snack, due_at) SELECT 'secret-' || id, id, 'morning', id FROM phones").run();
    const text = await (await call('GET', '/api/account', { cookie: ana })).text();
    expect(JSON.parse(text)).toMatchObject({
      email: 'ana@example.com', data: { weight: 60 }, phones: [{ timeZone: 'Europe/Lisbon' }], reminders: [{ about: 'morning' }],
    });
    expect(text).not.toMatch(/secret|rui@|"weight":90/);
  });

  it('deletes everything about one person, on every phone, and nothing about anyone else', async () => {
    const ana = await enter('ana@example.com');
    await env.DB.prepare('UPDATE codes SET sent_at = 0').run();
    const otherPhone = await enter('ana@example.com');
    const rui = await enter('rui@example.com');
    await save(ana, 60);
    await save(rui, 90);
    expect((await call('DELETE', '/api/account', { cookie: ana, origin: 'https://other.example' })).status).toBe(403);
    const response = await call('DELETE', '/api/account', { cookie: ana });
    expect([response.status, response.headers.get('Set-Cookie')?.startsWith('session=;')]).toEqual([204, true]);
    for (const cookie of [ana, otherPhone]) expect((await call('GET', '/api/data', { cookie })).status).toBe(401);
    for (const table of ['users', 'codes', 'sessions', 'app_data'])
      expect([table, (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>())?.n]).toEqual([table, 1]);
    expect(await read(rui)).toMatchObject({ email: 'rui@example.com', data: { weight: 90 } });
    // Signing in again starts from nothing.
    expect((await read(await enter('ana@example.com'))).data).toBeNull();
  });
});

describe('snack ideas', () => {
  const foods = ['Queijo', 'Pão', 'Pitanga'];
  const reply = (content: unknown) => ({ choices: [{ message: { content: typeof content === 'string' ? content : JSON.stringify(content) } }] });
  const good = { alone: [3], dishes: [{ foods: [2, 1], pt: 'Pão com queijo', en: 'Bread with cheese', uses: ['toaster'] }] };
  const run = vi.fn<NonNullable<Env['AI']>['run']>();
  const problems = vi.spyOn(console, 'error');
  beforeEach(() => {
    env.AI = { run };
    run.mockReset().mockResolvedValue(reply(good));
    problems.mockReset().mockImplementation(() => undefined);
  });
  afterAll(() => {
    env.AI = undefined;
    problems.mockRestore();
  });

  it('come back with the names, and only the names were sent', async () => {
    const cookie = await enter('ana@example.com');
    const response = await call('POST', '/api/ideas', { cookie, body: { foods, equipment: ['toaster', 'rocket', 'stove'] } });
    expect(await response.json()).toEqual({
      asked: foods,
      equipment: ['stove', 'toaster'],
      withSteps: true,
      alone: ['Pitanga'],
      dishes: [{ foods: ['Pão', 'Queijo'], title: { pt: 'Pão com queijo', en: 'Bread with cheese' }, uses: ['toaster'] }],
    });
    expect(JSON.stringify(run.mock.calls)).toContain('Equipment: stove, toaster');
    expect(JSON.stringify(run.mock.calls)).toContain('1. Queijo');
    expect(JSON.stringify(run.mock.calls)).not.toContain('ana@');
  });

  it('are only for people who signed in, and need foods', async () => {
    expect((await call('POST', '/api/ideas', { body: { foods } })).status).toBe(401);
    const cookie = await enter('ana@example.com');
    for (const wrong of [undefined, [], [1], [''], 'Pão']) expect((await call('POST', '/api/ideas', { cookie, body: { foods: wrong } })).status).toBe(400);
    expect(run).not.toHaveBeenCalled();
  });

  it('leave out what is not in the list', async () => {
    const cookie = await enter('ana@example.com');
    const names = { pt: 'Tosta', en: 'Toast', uses: [] };
    const dishes = [{ foods: [2, 9], ...names }, { foods: [1, 1], ...names }, { foods: [], ...names }, { foods: [3] }, 'x', { foods: [3], pt: 'a'.repeat(61), en: 'Long', uses: [] }, { foods: [3], ...names, uses: ['blender'] }, { foods: [3], ...names, pt: 'Batido', uses: ['microwave'] }, { foods: [1, 3], uses: [], pt: ' queijo\n com pitanga. ', en: 'Cheese' }];
    run.mockResolvedValue(reply({ alone: [0, 9, 'x', 3], dishes }));
    const response = await call('POST', '/api/ideas', { cookie, body: { foods, equipment: ['microwave'] } });
    expect(await response.json()).toEqual({
      asked: foods,
      equipment: ['microwave'],
      withSteps: true,
      alone: ['Pitanga'],
      dishes: [{ foods: ['Queijo', 'Pitanga'], title: { pt: 'Queijo com pitanga', en: 'Cheese' }, uses: [] }],
    });
  });

  it('say how to make them, only when every part can be trusted', async () => {
    const cookie = await enter('ana@example.com');
    const how = { minutes: 3, howPt: ' Torra o pão  e põe o queijo por cima. ', howEn: 'Toast it in the sandwichPress.' };
    const wrong = [
      { minutes: 0 }, { minutes: 11 }, { minutes: 2.5 }, { minutes: '3' }, { howPt: '' }, { howEn: undefined }, { howPt: 'a'.repeat(161) },
      { howPt: 'Aquece no micro-ondas.' }, { howEn: 'Put it in the oven.' }, { howPt: 'Junta as pitangas.' },
    ];
    run.mockResolvedValue(reply({ alone: [], dishes: [{}, ...wrong].map((change) => ({ ...good.dishes[0], uses: ['sandwichPress'], ...how, ...change })) }));
    const response = await call('POST', '/api/ideas', { cookie, body: { foods, equipment: ['sandwichPress', 'microwave'] } });
    const { dishes } = await response.json<{ dishes: { how?: unknown }[] }>();
    expect(dishes.map((dish) => dish.how)).toEqual([
      { minutes: 3, steps: { pt: 'Torra o pão e põe o queijo por cima.', en: 'Toast it in the sandwich press.' } },
      ...wrong.map(() => undefined),
    ]);
  });

  it('try another model when the first one fails, and then give up', async () => {
    const cookie = await enter('ana@example.com');
    run.mockRejectedValueOnce(new Error('busy')).mockResolvedValueOnce({ response: good });
    expect((await call('POST', '/api/ideas', { cookie, body: { foods } })).status).toBe(200);
    run.mockResolvedValue(reply('Sorry, no'));
    expect((await call('POST', '/api/ideas', { cookie, body: { foods } })).status).toBe(502);
    expect(run).toHaveBeenCalledTimes(4);
    env.AI = undefined;
    expect((await call('POST', '/api/ideas', { cookie, body: { foods } })).status).toBe(502);
  });

  it('stop at the limit for the day, for one person and for everyone', async () => {
    const cookie = await enter('ana@example.com');
    const ask = async (who: string) => (await call('POST', '/api/ideas', { cookie: who, body: { foods } })).status;
    expect(await ask(cookie)).toBe(200);
    await env.DB.prepare('UPDATE idea_requests SET count = 30').run();
    expect(await ask(cookie)).toBe(429);
    const other = await enter('rui@example.com');
    expect(await ask(other)).toBe(200);
    await env.DB.prepare('UPDATE idea_requests SET count = 249').run();
    expect(await ask(other)).toBe(429);
    expect(run).toHaveBeenCalledTimes(2);
  });
});

describe('the widget key', () => {
  const PATH = '/api/widget?timeZone=Europe/Lisbon&language=pt';
  const create = async (cookie: string) => (await (await call('POST', '/api/widget/key', { cookie })).json<{ key: string }>()).key;
  const status = async (method: string, path: string, key: string) => (await call(method, path, { key })).status;

  it('opens the widget and nothing else', async () => {
    const cookie = await enter('ana@example.com');
    const key = await create(cookie);
    const response = await call('GET', PATH, { key });
    expect([response.status, await response.json()]).toMatchObject([200, { title: 'Abre o Cacho para começar' }]);
    for (const path of ['/api/data', '/api/account', '/api/widget/key']) expect([path, await status('GET', path, key)]).toEqual([path, 401]);
    for (const path of ['/api/data', '/api/account', '/api/widget/key']) expect([path, await status('DELETE', path, key)]).toEqual([path, 401]);
    expect(await status('POST', '/api/widget', key)).toBe(404);
  });

  it('is needed, and a session or a wrong time zone does not do', async () => {
    const cookie = await enter('ana@example.com');
    const key = await create(cookie);
    expect((await call('GET', PATH)).status).toBe(401);
    expect((await call('GET', PATH, { cookie })).status).toBe(401);
    expect(await status('GET', PATH, 'a'.repeat(64))).toBe(401);
    expect(await status('GET', '/api/widget?timeZone=Moon', key)).toBe(400);
    expect((await call('POST', '/api/widget/key')).status).toBe(401);
    expect((await call('POST', '/api/widget/key', { cookie, origin: 'https://other.example' })).status).toBe(403);
  });

  it('stops working when it is replaced, removed, or the person leaves', async () => {
    const cookie = await enter('ana@example.com');
    const first = await create(cookie);
    const second = await create(cookie);
    expect([await status('GET', PATH, first), await status('GET', PATH, second)]).toEqual([401, 200]);
    const request = new Request(`http://localhost${PATH}`, { headers: { Authorization: `Bearer ${second}` } });
    expect((await worker.fetch(request as Parameters<typeof worker.fetch>[0], { ...env, ALLOWED_EMAILS: '' })).status).toBe(401);
    await call('DELETE', '/api/widget/key', { cookie });
    expect(await status('GET', PATH, second)).toBe(401);
    expect(await (await call('GET', '/api/widget/key', { cookie })).json()).toEqual({});
    const third = await create(cookie);
    await call('DELETE', '/api/account', { cookie });
    expect(await status('GET', PATH, third)).toBe(401);
  });

  it('is stored as a hash, and is not in the download', async () => {
    const cookie = await enter('ana@example.com');
    const key = await create(cookie);
    expect(JSON.stringify(await env.DB.prepare('SELECT * FROM widget_keys').all())).not.toContain(key);
    const text = await (await call('GET', '/api/account', { cookie })).text();
    expect(text).toContain('"widget":{"createdAt":');
    expect(text).not.toContain(key);
  });
});
