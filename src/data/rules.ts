import type { Food, Meal, MealIdea, MealKind } from './types';

/** How long "Remind me in 20 min" waits. It becomes a setting later. */
export const REMIND_AGAIN_MINUTES = 20;

/** Ideas that need only foods available in this space. */
export function ideasFor(kind: MealKind, spaceId: string, foods: readonly Food[], ideas: readonly MealIdea[]) {
  const here = new Set(foods.filter((food) => food.spaceId === spaceId && food.available).map((food) => food.name));
  return ideas.filter((idea) => idea.kind === kind && idea.foods.every((name) => here.has(name)));
}

/** Puts ideas that use the kept foods first, so only the missing part of a suggestion changes. */
export function closestFirst(ideas: readonly MealIdea[], kept: readonly string[]) {
  const shared = (idea: MealIdea) => idea.foods.filter((name) => kept.includes(name)).length;
  return [...ideas].sort((a, b) => shared(b) - shared(a));
}

export function addMinutes(time: string, minutes: number) {
  const [hours = 0, mins = 0] = time.split(':').map(Number);
  const total = (hours * 60 + mins + minutes) % (24 * 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export const dueTime = (meal: Meal) => meal.movedTo ?? meal.time;

/** The first meal that has not been eaten, counting reminders that were moved. */
export function nextMeal(meals: readonly Meal[]) {
  return meals.filter((meal) => !meal.eaten).sort((a, b) => dueTime(a).localeCompare(dueTime(b)))[0];
}
