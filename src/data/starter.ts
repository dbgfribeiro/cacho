import { toDay } from './dates';
import type { AppData } from './types';

/** What a new account starts with. */
export const starterData = (today = toDay(new Date())): AppData => ({
  day: today,
  spaces: [{ id: 'home', name: 'Home', at: 'at home' }],
  favouriteId: 'home',
  spaceId: 'home',
  foods: [],
  mainMeals: { lunch: '13:00', dinner: '20:00' },
  snacks: [
    { id: 'morning', name: 'Morning snack', eaten: false },
    { id: 'afternoon', name: 'Afternoon snack', eaten: false },
  ],
  hiddenIdeas: [],
  drinks: [],
  pastDays: [],
  workouts: [],
  weights: [],
  settings: {
    remindMinutes: 20,
    missedAfter: 60,
    extraAfterMissed: true,
    hideFor: 'suggestion',
    askEvening: true,
    workoutGoal: 3,
    waterGoal: 1500,
  },
});
