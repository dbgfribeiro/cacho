// Made-up data for the tests, and for new accounts while developing.
import { startAreas } from './areas';
import { startCategories } from './categories';
import { addDays, toDay } from './dates';
import type { AppData, Food } from './types';

const stock = (spaceId: string, available: readonly string[], missing: readonly string[]): Food[] =>
  [...available, ...missing].map((name) => ({
    id: `${spaceId}-${name}`,
    name,
    spaceId,
    available: available.includes(name),
  }));

export function sampleData(today = toDay(new Date())): AppData {
  const eaten = [2, 1, 2, 2, 0, 1, 2];
  const water = [1500, 1250, 1000, 1750, 500, 1250, 1750];
  return {
    day: today,
    spaces: [
      { id: 'office', name: 'Office', preset: 'office' },
      { id: 'home', name: 'Home', preset: 'home' },
      { id: 'parents', name: "Parents' house", preset: 'parents' },
    ],
    favouriteId: 'office',
    spaceId: 'office',
    foods: [
      ...stock(
        'office',
        ['Bananas', 'Peanuts', 'Granola bars', 'Apples', 'Crackers', 'Milk'],
        ['Yoghurt', 'Cashews'],
      ),
      ...stock('home', ['Eggs', 'Bread', 'Milk', 'Yoghurt', 'Granola bars'], ['Bananas', 'Cashews']),
      ...stock('parents', ['Apples', 'Bread', 'Cheese'], ['Milk']),
    ],
    categories: startCategories,
    mainMeals: { breakfast: '08:00', lunch: '13:00', dinner: '20:00' },
    snacks: [
      { id: 'morning', name: 'Morning snack', eaten: true },
      { id: 'afternoon', name: 'Afternoon snack', eaten: false },
    ],
    hiddenIdeas: [],
    drinks: Array.from({ length: 3 }, () => ({ kind: 'glass', ml: 250 })),
    pastDays: eaten.map((count, i) => ({ date: addDays(today, i - eaten.length), eaten: count, planned: 2, waterMl: water[i] })),
    areas: startAreas,
    workouts: [
      { id: 'w1', date: addDays(today, -9), time: '18:30', areas: ['Legs', 'Core'] },
      { id: 'w2', date: addDays(today, -4), time: '19:00', areas: ['Back', 'Arms'] },
      { id: 'w3', date: addDays(today, -1), time: '18:15', areas: ['Chest', 'Shoulders'] },
    ],
    weights: [70, 70.2, 70.1, 70.5, 70.4, 70.8].map((kg, i) => ({ date: addDays(today, (i - 6) * 7), kg })),
    settings: {
      remindMinutes: 20,
      missedAfter: 60,
      extraAfterMissed: true,
      hideFor: 'suggestion',
      askEvening: true,
      workoutGoal: 3,
      waterGoal: 1500,
    },
  };
}
