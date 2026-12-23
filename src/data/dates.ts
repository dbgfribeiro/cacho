/** Local days as "2026-12-23", which sort and compare as text. */
export function toDay(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const parse = (day: string) => new Date(`${day}T12:00:00`);

export function addDays(day: string, days: number) {
  const date = parse(day);
  date.setDate(date.getDate() + days);
  return toDay(date);
}

export const daysBetween = (from: string, to: string) =>
  Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000);

/** Monday to Sunday. */
export function weekOf(day: string) {
  const monday = addDays(day, -((parse(day).getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

const short = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
export const formatDay = (day: string) => short.format(parse(day));

const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' });
export const weekdayName = (day: string) => weekday.format(parse(day));

export function timeNow() {
  return new Date().toTimeString().slice(0, 5);
}
