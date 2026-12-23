// Made-up data, until the app has a server. It starts again every time the page loads.
import { addDays, toDay } from './dates';
import type { AppData, Food, SnackIdea } from './types';

const stock = (spaceId: string, available: readonly string[], missing: readonly string[]): Food[] =>
  [...available, ...missing].map((name) => ({
    id: `${spaceId}-${name}`,
    name,
    spaceId,
    available: available.includes(name),
  }));

export function sampleData(today = toDay(new Date())): AppData {
  const eaten = [2, 1, 2, 2, 0, 1, 2];
  return {
    day: today,
    spaces: [
      { id: 'office', name: 'Office', at: 'at the office' },
      { id: 'home', name: 'Home', at: 'at home' },
      { id: 'parents', name: "Parents' house", at: "at your parents' house" },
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
    mainMeals: { lunch: '13:00', dinner: '20:00' },
    snacks: [
      { id: 'morning', name: 'Morning snack', eaten: true },
      { id: 'afternoon', name: 'Afternoon snack', eaten: false },
    ],
    hiddenIdeas: [],
    glasses: 3,
    pastDays: eaten.map((count, i) => ({ date: addDays(today, i - eaten.length), eaten: count, planned: 2 })),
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
    },
  };
}

/** Foods that go well together. Single foods are suggested without being listed here. */
export const pairings: readonly SnackIdea[] = [
  { title: 'Banana and some peanuts', foods: ['Bananas', 'Peanuts'] },
  { title: 'Banana and a granola bar', foods: ['Bananas', 'Granola bars'] },
  { title: 'Apple and some peanuts', foods: ['Apples', 'Peanuts'] },
  { title: 'Granola bar and milk', foods: ['Granola bars', 'Milk'] },
  { title: 'Yoghurt and a granola bar', foods: ['Yoghurt', 'Granola bars'] },
  { title: 'Apple and some cashews', foods: ['Apples', 'Cashews'] },
  { title: 'Crackers and some peanuts', foods: ['Crackers', 'Peanuts'] },
  { title: 'Crackers and milk', foods: ['Crackers', 'Milk'] },
  { title: 'Cheese sandwich', foods: ['Bread', 'Cheese'] },
  { title: 'Eggs on toast', foods: ['Eggs', 'Bread'] },
];
