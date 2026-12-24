import { titleOf } from '../src/data/ideas';
import { dueReminders, localTime, MINUTE, type DueReminder } from '../src/data/reminders';
import type { AppData } from '../src/data/types';
import { upgrade } from '../src/data/upgrade';
import { en } from '../src/i18n/en';
import { pt } from '../src/i18n/pt';
import { mayUse, type User } from './auth';
import type { Language } from './email';
import { sendPush, type Subscription } from './push';

const texts = { en, pt };
const PHONES = 10;
const KEEP_FOR = 60 * 60;
const HISTORY = 30 * 24 * 60 * MINUTE;

interface Phone extends Subscription {
  id: number;
  origin: string;
  time_zone: string;
  language: Language;
  created_at: number;
}

export interface PhoneDetails {
  subscription: Subscription;
  origin: string;
  timeZone: string;
  language: Language;
}

export function isTimeZone(value: unknown): value is string {
  try {
    return typeof value === 'string' && value !== '' && localTime(0, value).day !== '';
  } catch {
    return false;
  }
}

/** Turns reminders on for a phone, or updates its language and time zone. */
export async function savePhone(env: Env, user: User, sessionHash: string, { subscription, origin, timeZone, language }: PhoneDetails, now = Date.now()) {
  await env.DB.batch([
    // A phone that changed hands no longer gets the reminders of the person before.
    env.DB.prepare('DELETE FROM phones WHERE endpoint = ? AND user_id <> ?').bind(subscription.endpoint, user.id),
    env.DB.prepare(
      `INSERT INTO phones (user_id, session_hash, endpoint, p256dh, auth, origin, time_zone, language, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
       ON CONFLICT (endpoint) DO UPDATE SET session_hash = ?2, p256dh = ?4, auth = ?5, origin = ?6, time_zone = ?7, language = ?8`,
    ).bind(user.id, sessionHash, subscription.endpoint, subscription.p256dh, subscription.auth, origin, timeZone, language, now),
    env.DB.prepare('DELETE FROM phones WHERE user_id = ?1 AND id NOT IN (SELECT id FROM phones WHERE user_id = ?1 ORDER BY id DESC LIMIT ?2)').bind(user.id, PHONES),
  ]);
}

export const removePhone = (env: Env, user: User, endpoint: string) =>
  env.DB.prepare('DELETE FROM phones WHERE user_id = ? AND endpoint = ?').bind(user.id, endpoint).run();

/** Says that a reminder arrived. Its id is random, and only the phone that got it knows it. */
export const confirmReminder = (env: Env, id: string, now = Date.now()) =>
  env.DB.prepare('UPDATE reminders SET received_at = ? WHERE id = ? AND received_at IS NULL').bind(now, id).run();

const isGone = (status: number) => status === 404 || status === 410;

async function send(env: Env, phone: Phone, message: object) {
  if (!env.VAPID_JWK) throw new Error('VAPID_JWK is not set');
  const status = await sendPush(phone, message, { privateKey: env.VAPID_JWK, contact: phone.origin, keepFor: KEEP_FOR });
  // The person turned notifications off, or deleted the app.
  if (isGone(status)) await env.DB.prepare('DELETE FROM phones WHERE id = ?').bind(phone.id).run();
  else if (status < 200 || status > 299) console.error(`A reminder was refused: ${String(status)}`);
  return status;
}

/** What the notification says, in the language of the phone. */
function write(due: DueReminder, language: Language) {
  const { ideas, reminders, suggestion } = texts[language];
  if (due.about === 'water') {
    const litres = (ml: number) => new Intl.NumberFormat(language === 'pt' ? 'pt-PT' : 'en-GB', { maximumFractionDigits: 2 }).format(ml / 1000);
    const body = reminders.waterSoFar.replace('{{done}}', litres(due.drunkMl)).replace('{{goal}}', litres(due.goalMl));
    return { title: reminders.water, body: due.drunkMl > 0 ? body : reminders.waterFirst, url: '/' };
  }
  if (due.about === 'evening') return { title: reminders.evening, body: reminders.eveningBody, url: '/' };
  const food = due.idea ? titleOf(due.idea, ideas, language) : suggestion.shop;
  if (due.about === 'before') return { title: reminders.before.replace('{{time}}', due.workoutAt), body: food, url: '/snacks/before' };
  const { about, extra } = due;
  // A function, because a food name with "$" would mean something else as text.
  const body = extra ? `${food}. ${suggestion.extra.replace('{{food}}', () => extra)}` : food;
  return { title: reminders[about], body, url: `/snacks/${about}` };
}

async function remind(env: Env, phone: Phone, due: DueReminder) {
  // Two checks at the same time cannot both get past this. Only a failed try can be repeated.
  const reminder = await env.DB.prepare(
    `INSERT INTO reminders (id, phone_id, snack, due_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (phone_id, snack, due_at) DO UPDATE SET status = NULL WHERE status = 0 OR status = 429 OR status >= 500
     RETURNING id`,
  )
    .bind(crypto.randomUUID(), phone.id, due.about, due.dueAt)
    .first<{ id: string }>();
  if (!reminder) return;

  const message = { id: reminder.id, ...write(due, phone.language) };
  const status = await send(env, phone, message);
  if (!isGone(status)) await env.DB.prepare('UPDATE reminders SET status = ? WHERE id = ?').bind(status, reminder.id).run();
}

/** Sends one now, so the person can see that reminders arrive. */
export async function sendTest(env: Env, user: User, endpoint: string) {
  const phone = await env.DB.prepare('SELECT * FROM phones WHERE user_id = ? AND endpoint = ?').bind(user.id, endpoint).first<Phone>();
  if (!phone) return false;
  const { test, testBody } = texts[phone.language].reminders;
  const status = await send(env, phone, { id: crypto.randomUUID(), title: test, body: testBody, url: '/' });
  return status >= 200 && status <= 299;
}

/** Runs every minute. */
export async function sendDue(env: Env, now = Date.now()) {
  const { results } = await env.DB.prepare(
    `SELECT phones.*, users.email, app_data.data FROM phones
     JOIN sessions ON sessions.token_hash = phones.session_hash AND sessions.expires_at > ?
     JOIN users ON users.id = phones.user_id JOIN app_data ON app_data.user_id = phones.user_id`,
  )
    .bind(now)
    .all<Phone & { email: string; data: string }>();
  const jobs = results
    .filter(({ email }) => mayUse(env, email))
    .map(async (phone) => {
      const due = dueReminders(upgrade(JSON.parse(phone.data) as AppData), phone.time_zone, now, phone.created_at);
      for (const reminder of due) await remind(env, phone, reminder);
    });
  // A problem with one phone does not stop the others.
  for (const result of await Promise.allSettled(jobs)) if (result.status === 'rejected') console.error(result.reason);

  // Once a day is enough to clean up.
  if (new Date(now).toISOString().slice(11, 16) === '03:00') await env.DB.prepare('DELETE FROM reminders WHERE due_at < ?').bind(now - HISTORY).run();
}
