import { deleteAccount, exportAccount } from './account';
import { cleanEmail, currentUser, requestCode, sessionCookie, sessionHash, signIn, signOut } from './auth';
import { askForIdeas, readEquipment, readFoods } from './ideas';
import { publicKey, readSubscription } from './push';
import { confirmReminder, isTimeZone, removePhone, savePhone, sendDue, sendTest } from './reminders';
import { createWidgetKey, readWidget, removeWidgetKey, widgetKey } from './widget';

const MAX_BODY = 500_000;

const answer = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });

/** The JSON object in the request, or undefined when there is none. */
async function readBody(request: Request) {
  const text = await request.text();
  if (text.length > MAX_BODY) return undefined;
  try {
    const body: unknown = JSON.parse(text);
    return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

async function handle(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const route = `${request.method} ${url.pathname}`;

  // Codes and data only travel encrypted.
  if (url.protocol !== 'https:' && !import.meta.env.DEV) return answer(403);

  // Other websites cannot change anything in the person's name.
  const origin = request.headers.get('Origin');
  if (request.method !== 'GET' && origin !== null && origin !== url.origin) return answer(403);

  if (route === 'POST /api/session/code') {
    const body = await readBody(request);
    const email = cleanEmail(body?.email);
    if (!email) return answer(400);
    const result = await requestCode(env, email, Date.now(), body?.language === 'pt' ? 'pt' : 'en');
    if (typeof result === 'object') return answer(200, result);
    return answer(result === 'ok' ? 204 : 429);
  }
  if (route === 'POST /api/session') {
    const body = await readBody(request);
    const email = cleanEmail(body?.email);
    const code = typeof body?.code === 'string' ? body.code.replace(/\s/g, '') : '';
    if (!email || !/^\d{6}$/.test(code)) return answer(400);
    const token = await signIn(env, email, code);
    return token ? answer(204, undefined, { 'Set-Cookie': sessionCookie(token) }) : answer(401);
  }
  if (route === 'DELETE /api/session') {
    await signOut(env, request);
    return answer(204, undefined, { 'Set-Cookie': sessionCookie() });
  }

  if (route === 'POST /api/reminders/received') {
    const body = await readBody(request);
    if (typeof body?.id !== 'string') return answer(400);
    await confirmReminder(env, body.id);
    return answer(204);
  }

  // The widget has no session. Its key opens this address and nothing else.
  if (route === 'GET /api/widget') {
    const timeZone = url.searchParams.get('timeZone');
    if (!isTimeZone(timeZone)) return answer(400);
    const content = await readWidget(env, request, timeZone, url.searchParams.get('language') === 'pt' ? 'pt' : 'en');
    return content ? answer(200, content) : answer(401);
  }

  if (!['/api/account', '/api/data', '/api/ideas', '/api/phone', '/api/phone/test', '/api/widget/key'].includes(url.pathname)) return answer(404);
  const user = await currentUser(env, request);
  if (!user) return answer(401);

  if (route === 'GET /api/account') return answer(200, await exportAccount(env, user));
  if (route === 'DELETE /api/account') {
    await deleteAccount(env, user);
    return answer(204, undefined, { 'Set-Cookie': sessionCookie() });
  }

  if (route === 'POST /api/ideas') {
    const body = await readBody(request);
    const foods = readFoods(body?.foods);
    if (!foods) return answer(400);
    const ideas = await askForIdeas(env, user, foods, readEquipment(body?.equipment));
    return typeof ideas === 'object' ? answer(200, ideas) : answer(ideas === 'too-many' ? 429 : 502);
  }

  // GET gives the key a phone needs to turn reminders on.
  if (route === 'GET /api/phone') return env.VAPID_JWK ? answer(200, { key: publicKey(env.VAPID_JWK) }) : answer(503);
  if (route === 'PUT /api/phone') {
    const body = await readBody(request);
    const subscription = readSubscription(body?.subscription);
    if (!subscription || !isTimeZone(body?.timeZone)) return answer(400);
    const language = body.language === 'pt' ? 'pt' : 'en';
    await savePhone(env, user, await sessionHash(request), { subscription, origin: url.origin, timeZone: body.timeZone, language });
    return answer(204);
  }
  if (route === 'DELETE /api/phone' || route === 'POST /api/phone/test') {
    const body = await readBody(request);
    if (typeof body?.endpoint !== 'string') return answer(400);
    if (request.method === 'POST') return answer((await sendTest(env, user, body.endpoint)) ? 204 : 502);
    await removePhone(env, user, body.endpoint);
    return answer(204);
  }
  if (route === 'GET /api/widget/key') return answer(200, (await widgetKey(env, user)) ?? {});
  if (route === 'POST /api/widget/key') return answer(200, await createWidgetKey(env, user));
  if (route === 'DELETE /api/widget/key') {
    await removeWidgetKey(env, user);
    return answer(204);
  }
  if (url.pathname !== '/api/data') return answer(405);

  const load = async () => {
    const row = await env.DB.prepare('SELECT data, version FROM app_data WHERE user_id = ?')
      .bind(user.id)
      .first<{ data: string; version: number }>();
    return { email: user.email, version: row?.version ?? 0, data: row ? (JSON.parse(row.data) as unknown) : null };
  };

  if (request.method === 'GET') return answer(200, await load());
  if (request.method === 'PUT') {
    const body = await readBody(request);
    const { data, version } = body ?? {};
    if (typeof data !== 'object' || data === null || Array.isArray(data) || !Number.isInteger(version)) return answer(400);
    // Saves only over the version the app last saw, so one phone never erases what another one saved.
    const saved = await env.DB.prepare(
      `INSERT INTO app_data (user_id, data, version, updated_at) SELECT ?1, ?2, 1, ?4 WHERE ?3 = 0 OR EXISTS (SELECT 1 FROM app_data WHERE user_id = ?1)
       ON CONFLICT (user_id) DO UPDATE SET data = ?2, version = version + 1, updated_at = ?4 WHERE version = ?3
       RETURNING version`,
    )
      .bind(user.id, JSON.stringify(data), version, Date.now())
      .first<{ version: number }>();
    return saved ? answer(200, saved) : answer(409, await load());
  }
  return answer(405);
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (error) {
      console.error(error);
      return answer(500);
    }
  },
  async scheduled(_event, env) {
    await sendDue(env);
  },
} satisfies ExportedHandler<Env>;
