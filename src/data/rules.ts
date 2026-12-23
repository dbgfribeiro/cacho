import { daysBetween, weekOf } from './dates';
import { areas, type AppData, type Area, type Food, type MainMeals, type Snack, type SnackIdea, type Space, type Workout } from './types';

export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const placeText = (space: Space) => space.at ?? `at ${space.name}`;

/** Every snack that can be made with what is in the current space: pairings first, then single foods. */
export function ideasFor({ foods, spaceId }: Pick<AppData, 'foods' | 'spaceId'>, pairings: readonly SnackIdea[]): SnackIdea[] {
  const here = foods.filter((food) => food.spaceId === spaceId && food.available);
  const has = (name: string) => here.some((food) => sameName(food.name, name));
  return [
    ...pairings.filter((idea) => idea.foods.every(has)),
    ...here.map(({ name }) => ({ title: name, foods: [name] })),
  ];
}

/** Puts ideas that use the kept foods first, so only the missing part of a suggestion changes. */
export function closestFirst(ideas: readonly SnackIdea[], kept: readonly string[]) {
  const shared = (idea: SnackIdea) => idea.foods.filter((name) => kept.includes(name)).length;
  return [...ideas].sort((a, b) => shared(b) - shared(a));
}

const toMinutes = (time: string) => {
  const [hours = 0, mins = 0] = time.split(':').map(Number);
  return hours * 60 + mins;
};

const DAY = 24 * 60;

function toTime(minutes: number) {
  const total = ((minutes % DAY) + DAY) % DAY;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export const addMinutes = (time: string, minutes: number) => toTime(toMinutes(time) + minutes);

/** How long before lunch the morning snack is suggested. */
const BEFORE_LUNCH = 150;

/** The morning snack goes 2.5 hours before lunch. The afternoon one goes halfway between lunch and dinner. */
export function suggestedTime(id: Snack['id'], { lunch, dinner }: MainMeals) {
  const minutes = id === 'morning' ? Math.max(0, toMinutes(lunch) - BEFORE_LUNCH) : (toMinutes(lunch) + toMinutes(dinner)) / 2;
  return toTime(Math.round(minutes / 5) * 5);
}

/** Whether a time keeps the snack on its side of lunch, and before dinner. */
export function fitsAround(id: Snack['id'], time: string, { lunch, dinner }: MainMeals) {
  return id === 'morning' ? time < lunch : time > lunch && time < dinner;
}

export const snackTime = (snack: Snack, mainMeals: MainMeals) => snack.ownTime ?? suggestedTime(snack.id, mainMeals);

/** When the reminder is due, counting one that was moved. */
export const dueTime = (snack: Snack, mainMeals: MainMeals) => snack.movedTo ?? snackTime(snack, mainMeals);

/** The first snack that has not been eaten. */
export function nextSnack({ snacks, mainMeals }: Pick<AppData, 'snacks' | 'mainMeals'>) {
  return snacks
    .filter((snack) => !snack.eaten)
    .sort((a, b) => dueTime(a, mainMeals).localeCompare(dueTime(b, mainMeals)))[0];
}

export interface ShoppingItem {
  name: string;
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
    else items.push({ name: food.name, spaceIds: [food.spaceId] });
  }
  return items;
}

export function workoutsThisWeek(workouts: readonly Workout[], today: string) {
  const week = weekOf(today);
  return workouts.filter(({ date }) => week.includes(date));
}

/** The trained area that has waited longest, once it has been a week. Areas never trained do not count. */
export function longestWait(workouts: readonly Workout[], today: string): { area: Area; days: number } | undefined {
  return areas
    .flatMap((area) => {
      const last = workouts.filter((workout) => workout.areas.includes(area)).map(({ date }) => date).sort().at(-1);
      return last ? [{ area, days: daysBetween(last, today) }] : [];
    })
    .filter(({ days }) => days >= 7)
    .sort((a, b) => b.days - a.days)[0];
}

/** Snacks eaten and planned for each day of this week. Days still to come have no numbers. */
export function snacksThisWeek({ pastDays, snacks }: Pick<AppData, 'pastDays' | 'snacks'>, today: string) {
  return weekOf(today).map((date) => {
    if (date === today) return { date, eaten: snacks.filter((snack) => snack.eaten).length, planned: snacks.length };
    return pastDays.find((day) => day.date === date) ?? { date, eaten: 0, planned: 0 };
  });
}

/** Reads "60.4" or "60,4". Returns undefined when it cannot be a body weight. */
export function parseWeight(text: string) {
  if (!/^\d{2,3}([.,]\d)?$/.test(text.trim())) return undefined;
  const kg = Number(text.trim().replace(',', '.'));
  return kg >= 30 && kg <= 300 ? kg : undefined;
}
