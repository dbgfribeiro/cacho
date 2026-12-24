import { titleOf } from '../src/data/ideas';
import { firstIdea, localTime } from '../src/data/reminders';
import { dueTime, nextSnack, snacksOver, snackTime } from '../src/data/rules';
import type { AppData } from '../src/data/types';
import { upgrade } from '../src/data/upgrade';
import { glassLevels, totalMl } from '../src/data/water';
import { en } from '../src/i18n/en';
import { pt } from '../src/i18n/pt';
import { reducer } from '../src/state/reducer';
import { hash, mayUse, newToken, type User } from './auth';
import type { Language } from './email';

const texts = { en, pt };

/** What the widget shows, ready to draw. The script on the phone only places it. */
export interface WidgetContent {
  /** The local day it is about, so the phone never shows yesterday's. */
  day: string;
  /** Such as "Afternoon snack". */
  label: string;
  time?: string;
  /** Such as "Toast with scrambled egg". */
  title: string;
  /** The screen that opens with a tap. */
  path: string;
  /** Missing until the first-time setup is done. */
  water?: { title: string; total: string; goal: string; /** One for each glass, from 0 to 1. */ glasses: number[] };
}

export const widgetKey = async (env: Env, user: User) =>
  (await env.DB.prepare('SELECT created_at AS createdAt FROM widget_keys WHERE user_id = ?').bind(user.id).first<{ createdAt: number }>()) ?? undefined;

/** Only the person sees the key, and only now. The server keeps its hash. The key before it stops working. */
export async function createWidgetKey(env: Env, user: User, now = Date.now()) {
  const key = newToken();
  await env.DB.prepare(
    'INSERT INTO widget_keys (user_id, key_hash, created_at) VALUES (?1, ?2, ?3) ON CONFLICT (user_id) DO UPDATE SET key_hash = ?2, created_at = ?3',
  )
    .bind(user.id, await hash(key), now)
    .run();
  return { key, createdAt: now };
}

export const removeWidgetKey = (env: Env, user: User) => env.DB.prepare('DELETE FROM widget_keys WHERE user_id = ?').bind(user.id).run();

/** What to show for the key in the request. Nothing when the key does not work. */
export async function readWidget(env: Env, request: Request, timeZone: string, language: Language, now = Date.now()) {
  const key = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('Authorization') ?? '')?.[1];
  if (!key) return undefined;
  const row = await env.DB.prepare(
    `SELECT users.email, app_data.data FROM widget_keys JOIN users ON users.id = widget_keys.user_id
     LEFT JOIN app_data ON app_data.user_id = users.id WHERE key_hash = ?`,
  )
    .bind(await hash(key))
    .first<{ email: string; data: string | null }>();
  // Taking an email off the list also stops its widget.
  if (!row || !mayUse(env, row.email)) return undefined;
  return widgetContent(row.data ? upgrade(JSON.parse(row.data) as AppData) : undefined, timeZone, language, now);
}

export function widgetContent(saved: AppData | undefined, timeZone: string, language: Language, now: number): WidgetContent {
  const { ideas, snacks, suggestion, today, water, widget } = texts[language];
  const { day, time } = localTime(now, timeZone);
  if (!saved || saved.needsSetup) return { day, label: 'Cacho', title: widget.start, path: '/' };

  // The app may not have been opened yet today.
  const data = reducer(saved, { type: 'startDay', day });
  const litres = (ml: number) => new Intl.NumberFormat(language === 'pt' ? 'pt-PT' : 'en-GB', { maximumFractionDigits: 2 }).format(ml / 1000);
  const total = totalMl(data.drinks);
  const { waterGoal } = data.settings;
  const shared = {
    day,
    water: {
      title: water.title,
      total: `${litres(total)} L`,
      goal: water.ofGoal.replace('{{litres}}', litres(waterGoal)),
      glasses: glassLevels(total, waterGoal),
    },
  };

  const next = nextSnack(data, time);
  if (next) {
    const idea = firstIdea(data, next.id);
    const title = idea ? titleOf(idea, ideas, language) : suggestion.shop;
    return { ...shared, label: snacks[next.id], time: dueTime(next, data.mainMeals), title, path: `/snacks/${next.id}` };
  }
  const { meal, ateAll } = snacksOver(data, time);
  if (meal) return { ...shared, label: today[meal], time: data.mainMeals[meal], title: today.snacksDone, path: '/' };
  const [first] = data.snacks;
  const label = first ? today.tomorrow.replace('{{time}}', snackTime(first, data.mainMeals)) : 'Cacho';
  return { ...shared, label, title: ateAll ? today.restAll : today.rest, path: '/' };
}
