import { daysBetween, weekOf } from './dates';
import { offered } from './areas';
import { categoryId } from './categories';
import { fineAlone } from './kinds';
import type { AppData, Area, Food, MainMeals, PastDay, Snack, SnackIdea, Weight, Workout } from './types';
import { totalMl } from './water';

export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Puts ideas that use the kept foods first, so only the missing part of a suggestion changes. */
export function closestFirst(ideas: readonly SnackIdea[], kept: readonly string[]) {
  const shared = (idea: SnackIdea) => idea.foods.filter((name) => kept.includes(name)).length;
  return [...ideas].sort((a, b) => shared(b) - shared(a));
}

const toMinutes = (time: string) => {
  const [hours = 0, mins = 0] = time.split(':').map(Number);
  return hours * 60 + mins;
};

/** From an earlier time to a later one on the same day. */
export const minutesBetween = (from: string, to: string) => toMinutes(to) - toMinutes(from);

const DAY = 24 * 60;
const DAY_END = '23:59';

function toTime(minutes: number) {
  const total = ((minutes % DAY) + DAY) % DAY;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export const addMinutes = (time: string, minutes: number) => toTime(toMinutes(time) + minutes);

/** The main meals, in the order of the day. */
export const MEALS = ['breakfast', 'lunch', 'dinner'] as const satisfies readonly (keyof MainMeals)[];

/** The main meals before and after a snack. After the night one, the day ends. */
export const mealsAround = (id: Snack['id'], { breakfast, lunch, dinner }: MainMeals) =>
  id === 'morning' ? { from: breakfast, to: lunch } : id === 'afternoon' ? { from: lunch, to: dinner } : { from: dinner, to: DAY_END };

/** Each snack goes halfway between the meals around it. The night one goes two hours after dinner, when there is time. */
export function suggestedTime(id: Snack['id'], mainMeals: MainMeals) {
  const { from, to } = mealsAround(id, mainMeals);
  if (id === 'night' && toMinutes(from) + 120 < toMinutes(to)) return toTime(toMinutes(from) + 120);
  return toTime(Math.round((toMinutes(from) + toMinutes(to)) / 2 / 5) * 5);
}

/** Whether a time keeps the snack between the meals around it. */
export function fitsAround(id: Snack['id'], time: string, mainMeals: MainMeals) {
  const { from, to } = mealsAround(id, mainMeals);
  return time > from && time < to;
}

export const snackTime = (snack: Snack, mainMeals: MainMeals) => snack.ownTime ?? suggestedTime(snack.id, mainMeals);

/** When the reminder is due, counting one that was moved. */
export const dueTime = (snack: Snack, mainMeals: MainMeals) => snack.movedTo ?? snackTime(snack, mainMeals);

/** The morning snack ends at lunch, the afternoon one at dinner, and the night one with the day. */
const endTime = ({ id }: Snack, mainMeals: MainMeals) => mealsAround(id, mainMeals).to;

/** Not eaten by the next main meal. It can still be logged until the day ends. */
export const isSkipped = (snack: Snack, mainMeals: MainMeals, now: string) => !snack.eaten && now >= endTime(snack, mainMeals);

/** No answer some time after the reminder, while there is still time to eat it. */
export function isUnanswered(snack: Snack, mainMeals: MainMeals, minutes: number, now: string) {
  const since = toMinutes(now) - toMinutes(dueTime(snack, mainMeals));
  return !snack.eaten && since >= minutes && !isSkipped(snack, mainMeals, now);
}

/** Ready to eat, and easy to add to anything. */
const EXTRAS = ['nuts', 'dairy', 'fruit'];

/** One more food for the snack after a skipped one, on the same day. Never the whole snack that was skipped. */
export function extraFor(data: Omit<AppData, 'pastDays'>, snack: Snack, idea: SnackIdea | undefined, now: string) {
  const { snacks, mainMeals, settings, foods, spaceId, hiddenIdeas, categories } = data;
  const end = endTime(snack, mainMeals);
  const before = snacks.filter((other) => endTime(other, mainMeals) < end).at(-1);
  if (!idea || !settings.extraAfterMissed || !before || !isSkipped(before, mainMeals, now)) return undefined;

  const here = foods.filter((food) => food.spaceId === spaceId && food.available);
  const used = here.filter(({ name }) => idea.foods.includes(name)).map((food) => categoryId(food, categories));
  // Something different goes first, such as milk with a banana and peanuts.
  const order = [...EXTRAS.filter((id) => !used.includes(id)), ...EXTRAS.filter((id) => used.includes(id))];
  const possible = here.filter((food) => fineAlone(data, food) && !idea.foods.includes(food.name) && !hiddenIdeas.includes(food.name));
  return order.flatMap((id) => possible.filter((food) => categoryId(food, categories) === id))[0]?.name;
}

/** How long before and after a main meal the app shows the meal, not a snack. */
const BEFORE_MEAL = 30;
const AFTER_MEAL = 60;

/** The main meal it is time for, if any. A snack planned soon after the meal ends it early, so Today agrees with the reminder. */
export function mealNow({ mainMeals, snacks }: Pick<AppData, 'mainMeals' | 'snacks'>, now: string) {
  const near = (id: keyof MainMeals) => {
    const since = toMinutes(now) - toMinutes(mainMeals[id]);
    return since >= -BEFORE_MEAL && since < AFTER_MEAL;
  };
  const isOver = (id: keyof MainMeals) =>
    snacks.some((snack) => !snack.eaten && dueTime(snack, mainMeals) > mainMeals[id] && dueTime(snack, mainMeals) <= now);
  return MEALS.find((id) => near(id) && !isOver(id));
}

/** How far the day is on a line with the same space between all times, from 0 at the first to 1 at the last. */
export function dayProgress(times: readonly string[], now: string) {
  const next = times.findIndex((time) => time > now);
  if (next < 0) return 1;
  const [from, to] = [times[next - 1], times[next]];
  if (!from || !to) return 0;
  return (next - 1 + minutesBetween(from, now) / minutesBetween(from, to)) / (times.length - 1);
}

/** When "Remind me" would ask again. Nothing when that is too late for this snack. */
export function laterTime(snack: Snack, mainMeals: MainMeals, minutes: number, now: string) {
  const due = dueTime(snack, mainMeals);
  const from = now > due ? now : due;
  return toMinutes(from) + minutes < toMinutes(endTime(snack, mainMeals)) ? addMinutes(from, minutes) : undefined;
}

/** The first snack that can still be eaten in time. */
export function nextSnack({ snacks, mainMeals }: Pick<AppData, 'snacks' | 'mainMeals'>, now: string) {
  return snacks
    .filter((snack) => !snack.eaten && !isSkipped(snack, mainMeals, now))
    .sort((a, b) => dueTime(a, mainMeals).localeCompare(dueTime(b, mainMeals)))[0];
}

/** What the day looks like once no snack is left: the next main meal, or the end of the day. */
export function snacksOver({ snacks, mainMeals }: Pick<AppData, 'snacks' | 'mainMeals'>, now: string) {
  return { meal: MEALS.find((id) => mainMeals[id] > now), ateAll: snacks.every(({ eaten }) => eaten) };
}

export interface ShoppingItem extends Pick<Food, 'name' | 'icon' | 'category' | 'suggested'> {
  /** Every space where it has run out. */
  spaceIds: string[];
}

/** Every space, with the favourite first. */
export function favouriteFirst({ spaces, favouriteId }: Pick<AppData, 'spaces' | 'favouriteId'>) {
  return spaces
    .map((space) => ({ ...space, favourite: space.id === favouriteId }))
    .sort((a, b) => Number(b.favourite) - Number(a.favourite));
}

/** One entry per food, even when it is missing in several spaces. */
export function shoppingList(foods: readonly Food[]) {
  const items: ShoppingItem[] = [];
  for (const food of foods) {
    if (food.available) continue;
    const item = items.find(({ name }) => sameName(name, food.name));
    if (item) item.spaceIds.push(food.spaceId);
    else items.push({ name: food.name, icon: food.icon, category: food.category, suggested: food.suggested, spaceIds: [food.spaceId] });
  }
  return items;
}

export function workoutsInWeek(workouts: readonly Workout[], day: string) {
  const week = weekOf(day);
  return workouts.filter(({ date }) => week.includes(date));
}

/** Days since each area on offer was last trained, longest first. Areas never trained are left out. */
export function daysSinceTrained({ areas, workouts }: Pick<AppData, 'areas' | 'workouts'>, today: string): { area: Area; days: number }[] {
  return offered(areas)
    .flatMap((area) => {
      const last = workouts.filter((workout) => workout.areas.includes(area.id)).map(({ date }) => date).sort().at(-1);
      return last ? [{ area, days: daysBetween(last, today) }] : [];
    })
    .sort((a, b) => b.days - a.days);
}

/** What was eaten and drunk in the week that holds `day`. Days still to come, and days before the app, have no numbers. */
export function weekLog({ pastDays, snacks, drinks }: Pick<AppData, 'pastDays' | 'snacks' | 'drinks'>, today: string, day = today): PastDay[] {
  return weekOf(day).map((date) => {
    if (date === today) return { date, eaten: snacks.filter((snack) => snack.eaten).length, planned: snacks.length, waterMl: totalMl(drinks) };
    return pastDays.find((past) => past.date === date) ?? { date, eaten: 0, planned: 0 };
  });
}

/** Weights from the last `days`, or all of them. */
export const recentWeights = (weights: readonly Weight[], today: string, days?: number) =>
  days === undefined ? weights : weights.filter(({ date }) => daysBetween(date, today) <= days);

/** The scale of the weight chart. Whole kilos, at least 2 apart, so small changes do not look dramatic. The goal always fits. */
export function weightScale(weights: readonly number[], goal?: number) {
  // A goal under every weight has its name below its line, so it needs one more kilo.
  const values = goal === undefined ? weights : [...weights, goal < Math.min(...weights) ? goal - 1 : goal];
  const low = Math.floor(Math.min(...values));
  const high = Math.max(Math.ceil(Math.max(...values)), low + 2);
  const middle = (low + high) / 2;
  return Number.isInteger(middle) ? [low, middle, high] : [low, high];
}

/** Reads "60.4" or "60,4". Returns undefined when it cannot be a body weight. */
export function parseWeight(text: string) {
  if (!/^\d{2,3}([.,]\d)?$/.test(text.trim())) return undefined;
  const kg = Number(text.trim().replace(',', '.'));
  return kg >= 30 && kg <= 300 ? kg : undefined;
}
