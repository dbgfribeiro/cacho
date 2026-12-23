// Made-up data, until the app has a server. It starts again every time the page loads.
import type { Food, Meal, MealIdea, Space } from './types';

export const spaces: readonly Space[] = [
  { id: 'office', name: 'Office', at: 'at the office' },
  { id: 'home', name: 'Home', at: 'at home' },
  { id: 'parents', name: "Parents' house", at: "at your parents' house" },
];

const stock = (spaceId: string, available: readonly string[], missing: readonly string[]): Food[] =>
  [...available, ...missing].map((name) => ({
    id: `${spaceId}-${name}`,
    name,
    spaceId,
    available: available.includes(name),
  }));

export const foods: readonly Food[] = [
  ...stock(
    'office',
    ['Bananas', 'Peanuts', 'Granola bars', 'Chicken and rice', 'Tuna pasta', 'Apples', 'Crackers', 'Milk'],
    ['Yoghurt', 'Cashews'],
  ),
  ...stock('home', ['Eggs', 'Bread', 'Milk', 'Yoghurt', 'Granola bars', 'Tuna pasta'], ['Bananas']),
  ...stock('parents', ['Apples', 'Bread', 'Cheese'], ['Milk']),
];

export const meals: readonly Meal[] = [
  { id: 'morning-snack', name: 'Morning snack', kind: 'snack', time: '10:30', eaten: true },
  { id: 'lunch', name: 'Lunch', kind: 'main', time: '13:00', eaten: false },
  { id: 'afternoon-snack', name: 'Afternoon snack', kind: 'snack', time: '16:30', eaten: false },
  { id: 'dinner', name: 'Dinner', kind: 'main', time: '20:00', eaten: false },
];

export const ideas: readonly MealIdea[] = [
  { title: 'Banana and some peanuts', kind: 'snack', foods: ['Bananas', 'Peanuts'] },
  { title: 'Banana and a granola bar', kind: 'snack', foods: ['Bananas', 'Granola bars'] },
  { title: 'Apple and some peanuts', kind: 'snack', foods: ['Apples', 'Peanuts'] },
  { title: 'Granola bar and milk', kind: 'snack', foods: ['Granola bars', 'Milk'] },
  { title: 'Yoghurt and a granola bar', kind: 'snack', foods: ['Yoghurt', 'Granola bars'] },
  { title: 'Apple and some cashews', kind: 'snack', foods: ['Apples', 'Cashews'] },
  { title: 'Crackers and some peanuts', kind: 'snack', foods: ['Crackers', 'Peanuts'] },
  { title: 'Crackers and milk', kind: 'snack', foods: ['Crackers', 'Milk'] },
  { title: 'Apple', kind: 'snack', foods: ['Apples'] },
  { title: 'Cheese sandwich', kind: 'snack', foods: ['Bread', 'Cheese'] },
  { title: 'Chicken and rice', kind: 'main', foods: ['Chicken and rice'] },
  { title: 'Tuna pasta', kind: 'main', foods: ['Tuna pasta'] },
  { title: 'Eggs on toast', kind: 'main', foods: ['Eggs', 'Bread'] },
];
