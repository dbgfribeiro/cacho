import { startCategories } from './categories';
import { toDay } from './dates';
import { startAreas } from './areas';
import type { AppData } from './types';

/** What a new account starts with. */
export const starterData = (today = toDay(new Date())): AppData => ({
  day: today,
  spaces: [{ id: 'home', name: 'Home', preset: 'home' }],
  favouriteId: 'home',
  spaceId: 'home',
  foods: [],
  categories: startCategories,
  mainMeals: { breakfast: '08:00', lunch: '13:00', dinner: '20:00' },
  snacks: [
    { id: 'morning', name: 'Morning snack', eaten: false },
    { id: 'afternoon', name: 'Afternoon snack', eaten: false },
  ],
  hiddenIdeas: [],
  drinks: [],
  pastDays: [],
  areas: startAreas,
  workouts: [],
  weights: [],
  needsSetup: true,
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
