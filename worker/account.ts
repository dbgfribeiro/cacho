import type { User } from './auth';
import { widgetKey } from './widget';

/** Everything the server keeps about a person, for them to download. Keys and codes are left out, because they open the account. */
export async function exportAccount(env: Env, user: User) {
  const [person, saved, phones, reminders, widget] = await Promise.all([
    env.DB.prepare('SELECT created_at AS createdAt FROM users WHERE id = ?').bind(user.id).first<{ createdAt: number }>(),
    env.DB.prepare('SELECT data, updated_at AS updatedAt FROM app_data WHERE user_id = ?').bind(user.id).first<{ data: string; updatedAt: number }>(),
    env.DB.prepare('SELECT time_zone AS timeZone, language, created_at AS createdAt FROM phones WHERE user_id = ? ORDER BY id').bind(user.id).all(),
    env.DB.prepare(
      `SELECT reminders.snack AS about, reminders.due_at AS dueAt, reminders.received_at AS receivedAt FROM reminders
       JOIN phones ON phones.id = reminders.phone_id WHERE phones.user_id = ? ORDER BY reminders.due_at`,
    ).bind(user.id).all(),
    widgetKey(env, user),
  ]);
  return {
    email: user.email,
    createdAt: person?.createdAt,
    updatedAt: saved?.updatedAt,
    data: saved ? (JSON.parse(saved.data) as unknown) : null,
    phones: phones.results,
    reminders: reminders.results,
    widget: widget ?? null,
  };
}

/** Sessions, data, phones, reminders and the widget key go with the person. */
export const deleteAccount = (env: Env, user: User) =>
  env.DB.batch([
    env.DB.prepare('DELETE FROM codes WHERE email = ?').bind(user.email),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(user.id),
  ]);
