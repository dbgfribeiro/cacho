import { offered } from './areas';
import { suggestLook } from './foodIcons';
import type { Category, Food } from './types';

/** Foods without a category that still exists go here, so it cannot be removed. */
export const OTHER = 'other';

/** What everyone starts with, in the order they are shown. */
export const startCategories: readonly Category[] = (
  ['fruit', 'nuts', 'dairy', 'grains', 'spreads', 'protein', 'vegetables', 'drinks', 'sweets', OTHER] as const
).map((preset) => ({ id: preset, name: preset, preset }));

type Named = Pick<Food, 'name' | 'category' | 'suggested'>;

/** The one the person chose, the one the AI picked, or a guess from the name. */
export function categoryId({ name, category, suggested }: Named, categories: readonly Category[]) {
  const exists = (id: string) => offered(categories).some((one) => one.id === id);
  return [category, suggested?.category, suggestLook(name).category].find((id) => id !== undefined && exists(id)) ?? OTHER;
}

/** Categories that have foods, each with its own. "Other" is always last. */
export function byCategory<T extends Named>(foods: readonly T[], categories: readonly Category[]) {
  return otherLast(offered(categories))
    .map((category) => ({ category, foods: foods.filter((food) => categoryId(food, categories) === category.id) }))
    .filter((group) => group.foods.length > 0);
}

export const otherLast = (categories: readonly Category[]) => [
  ...categories.filter(({ id }) => id !== OTHER),
  ...categories.filter(({ id }) => id === OTHER),
];
