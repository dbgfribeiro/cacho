import { categoryId } from './categories';
import { addDays } from './dates';
import { ideasFor, repeats, type Eaten } from './ideas';
import { kindOf } from './kinds';
import { MEALS, addMinutes, dueTime, minutesBetween, snackTime } from './rules';
import type { AppData, MainMeals, Snack, SnackIdea, Workout, WorkoutPlan } from './types';

/** Eating this long before a workout is early enough, and a meal in this time needs nothing more. */
const BEFORE = 60;
const COVERED = 120;
/** How long after a workout the app suggests food, and how soon a main meal makes that unnecessary. */
const AFTER = 120;
const MEAL_SOON = 60;
/** How long after the planned time the app asks whether it happened. */
const DONE_AFTER = 60;

/** An hour after dinner, and never past the end of the day. */
export function eveningTime({ dinner }: MainMeals) {
  const time = addMinutes(dinner, 60);
  return time > dinner && time < '23:30' ? time : '23:30';
}

export const planFor = ({ plans = [] }: Pick<AppData, 'plans'>, date: string) => plans.find((plan) => plan.date === date);

/** Whether to ask about tomorrow. Any answer counts, also "not sure yet". */
export const asksTomorrow = (data: Pick<AppData, 'plans' | 'settings' | 'day'>) =>
  data.settings.askEvening && !planFor(data, addDays(data.day, 1));

export type Around = 'before' | 'after';

/** Easy to eat before. Building muscle after. */
const GOOD: Record<Around, readonly string[]> = { before: ['fruit', 'grains'], after: ['dairy', 'protein', 'nuts'] };

/** Everything there is to eat here, with what suits a workout and was not eaten lately first. */
export function workoutIdeas(data: Eaten & Pick<AppData, 'categories'>, when: Around) {
  const suits = (name: string) => {
    const food = data.foods.find((one) => one.name === name && one.spaceId === data.spaceId);
    // Peanut butter is a spread, and still made of nuts.
    return food !== undefined && (GOOD[when].includes(categoryId(food, data.categories)) || (when === 'after' && kindOf(food) === 'nutButter'));
  };
  const score = (idea: SnackIdea) => idea.foods.filter(suits).length - repeats(data, idea);
  return ideasFor(data).sort((a, b) => score(b) - score(a));
}

export const firstWorkoutIdea = (data: Eaten & Pick<AppData, 'categories' | 'hiddenIdeas'>, when: Around) =>
  workoutIdeas(data, when).find(({ id }) => !data.hiddenIdeas.includes(id));

/** What to eat before a planned workout: a snack or meal that is close enough already, or something of its own. */
export function foodBefore({ day, snacks, mainMeals }: Pick<AppData, 'day' | 'snacks' | 'mainMeals'>, { date, time }: WorkoutPlan) {
  if (!time) return undefined;
  const planned: { time: string; about: Snack['id'] | keyof MainMeals }[] = [
    ...MEALS.map((id) => ({ time: mainMeals[id], about: id })),
    // A snack moved today is back at its usual time tomorrow.
    ...snacks.map((snack) => ({ time: (date === day ? dueTime : snackTime)(snack, mainMeals), about: snack.id })),
  ];
  const near = planned
    .filter((one) => one.time <= time && minutesBetween(one.time, time) <= COVERED)
    .sort((a, b) => b.time.localeCompare(a.time))[0];
  if (near) return near;
  const own = addMinutes(time, -BEFORE);
  return own < time ? { time: own, about: 'before' as const } : undefined;
}

/** Today's workout, while it still makes sense to eat because of it. */
export function workoutToFeed({ day, workouts, mainMeals }: Pick<AppData, 'day' | 'workouts' | 'mainMeals'>, now: string): Workout | undefined {
  const last = workouts.filter(({ date }) => date === day).sort((a, b) => b.time.localeCompare(a.time))[0];
  if (!last || last.ateAfter || last.time > now || minutesBetween(last.time, now) > AFTER) return undefined;
  const mealSoon = MEALS.some((id) => mainMeals[id] >= last.time && minutesBetween(last.time, mainMeals[id]) <= MEAL_SOON);
  return mealSoon ? undefined : last;
}

type TrainingNow =
  | { about: 'after' }
  /** Did the planned workout happen? */
  | { about: 'did' }
  | { about: 'ask' }
  | { about: 'planned'; plan: WorkoutPlan & { time: string }; isToday: boolean };

/** The one thing about training that matters on Today right now. */
export function trainingNow(data: AppData, now: string): TrainingNow | undefined {
  if (workoutToFeed(data, now)) return { about: 'after' };
  const today = planFor(data, data.day);
  if (today?.time && today.time <= now && minutesBetween(today.time, now) >= DONE_AFTER) return { about: 'did' };
  if (now >= eveningTime(data.mainMeals) && asksTomorrow(data)) return { about: 'ask' };
  const plan = today?.time ? today : planFor(data, addDays(data.day, 1));
  return plan?.time ? { about: 'planned', plan: { ...plan, time: plan.time }, isToday: plan === today } : undefined;
}
