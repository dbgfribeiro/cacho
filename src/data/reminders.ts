import { reducer } from '../state/reducer';
import { snackIdeas, type Eaten } from './ideas';
import { dueTime, extraFor, isSkipped } from './rules';
import { asksTomorrow, eveningTime, firstWorkoutIdea, foodBefore, planFor } from './training';
import type { AppData, Snack, SnackIdea } from './types';
import { totalMl, WATER_TIMES } from './water';

export const MINUTE = 60_000;

/** Looks back a few minutes, so a reminder still goes out when a check is late or a try fails. */
const LOOK_BACK = 5;

interface DueSnack {
  about: Snack['id'];
  /** Nothing when the space has nothing to eat. */
  idea?: SnackIdea;
  /** One more food, after a skipped snack. */
  extra?: string;
}

interface DueWater {
  about: 'water';
  drunkMl: number;
  goalMl: number;
}

/** Something to eat before a planned workout. */
interface DueBefore {
  about: 'before';
  idea?: SnackIdea;
  workoutAt: string;
}

/** With the start of the minute it was due. */
export type DueReminder = { dueAt: number } & (DueSnack | DueWater | DueBefore | { about: 'evening' });

/** Such as "2026-12-23" and "10:30". Throws when the time zone does not exist. */
export function localTime(at: number, timeZone: string) {
  const [day = '', time = ''] = new Intl.DateTimeFormat('sv-SE', { timeZone, dateStyle: 'short', timeStyle: 'short' }).format(at).split(' ');
  return { day, time };
}

/** What Today suggests first for a snack. */
export const firstIdea = (data: Eaten & Pick<AppData, 'hiddenIdeas'>, id: Snack['id']) =>
  snackIdeas(data, id).find(({ id }) => !data.hiddenIdeas.includes(id));

/** What to remind about now: snacks, water while the goal of the day is not reached, and training. The server runs this every minute, with the same rules as the app. */
export function dueReminders(saved: AppData, timeZone: string, now: number, since: number): DueReminder[] {
  const minute = Math.floor(now / MINUTE) * MINUTE;
  return Array.from({ length: LOOK_BACK }, (_, i) => minute - (LOOK_BACK - 1 - i) * MINUTE)
    .filter((dueAt) => dueAt >= since)
    .flatMap((dueAt) => {
      const { day, time } = localTime(dueAt, timeZone);
      // The app may not have been opened yet today.
      const data = reducer(saved, { type: 'startDay', day });
      const { remindWater, waterTimes = WATER_TIMES, waterGoal } = data.settings;
      const drunkMl = totalMl(data.drinks);
      const water: DueReminder[] =
        remindWater && waterTimes.includes(time) && drunkMl < waterGoal ? [{ about: 'water', dueAt, drunkMl, goalMl: waterGoal }] : [];
      const snacks = data.snacks
        .filter((snack) => !snack.eaten && dueTime(snack, data.mainMeals) === time && !isSkipped(snack, data.mainMeals, time))
        .map((snack) => {
          const idea = firstIdea(data, snack.id);
          return { about: snack.id, dueAt, idea, extra: extraFor(data, snack, idea, time) };
        });
      const plan = planFor(data, day);
      const before = plan && !plan.ateBefore ? foodBefore(data, plan) : undefined;
      const training: DueReminder[] = [
        ...(plan?.time && before?.about === 'before' && before.time === time
          ? [{ about: 'before' as const, dueAt, idea: firstWorkoutIdea(data, 'before'), workoutAt: plan.time }]
          : []),
        ...(eveningTime(data.mainMeals) === time && asksTomorrow(data) ? [{ about: 'evening' as const, dueAt }] : []),
      ];
      return [...snacks, ...water, ...training];
    });
}
