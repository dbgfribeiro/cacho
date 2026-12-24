import { startAreas } from './areas';
import { startCategories } from './categories';
import { addMinutes, sameName } from './rules';
import type { AppData, Area, Category, Drink, MainMeals, Settings, Space } from './types';
import { GLASS } from './water';

type Stored = Omit<AppData, 'areas' | 'categories' | 'drinks' | 'mainMeals' | 'settings' | 'spaces'> & {
  /** Before people could change them, everyone had the same ones. */
  areas?: readonly Area[];
  categories?: readonly Category[];
  drinks?: readonly Drink[];
  /** Before bottles, only the number of glasses was saved. */
  glasses?: number;
  /** Before breakfast, the day only had lunch and dinner. */
  mainMeals: Omit<MainMeals, 'breakfast'> & { breakfast?: string };
  settings: Omit<Settings, 'waterGoal'> & { waterGoal?: number };
  /** Before Portuguese, spaces named by the app carried their English wording. */
  spaces: readonly (Space & { at?: string })[];
};

const presets: Record<string, Space['preset']> = {
  'at home': 'home',
  'at the office': 'office',
  "at your parents' house": 'parents',
};

/** Adds the category for spreads, which came later, unless the person already made one. A removed one is still in the list. */
function withSpreads(categories: readonly Category[]) {
  if (categories.some(({ id, name }) => id === 'spreads' || sameName(name, 'Para barrar') || sameName(name, 'Spreads'))) return categories;
  const spreads = startCategories.filter(({ id }) => id === 'spreads');
  const after = categories.findIndex(({ id }) => id === 'grains') + 1;
  return [...categories.slice(0, after), ...spreads, ...categories.slice(after)];
}

/** 08:00, or an hour before the first thing already planned when that is earlier. */
function startBreakfast({ mainMeals: { lunch }, snacks }: Pick<Stored, 'mainMeals' | 'snacks'>) {
  const own = snacks.find(({ id }) => id === 'morning')?.ownTime;
  const first = own && own < lunch ? own : lunch;
  if (first > '08:00') return '08:00';
  return first > '01:00' ? addMinutes(first, -60) : '00:00';
}

/** Brings data saved by an earlier version up to date. */
export function upgrade(stored: AppData): AppData {
  const { glasses = 0, areas, categories: before, drinks, mainMeals, spaces, settings, ...rest } = stored as Stored;
  const categories = before && withSpreads(before);
  const current = areas && categories && categories === before && drinks && mainMeals.breakfast && settings.waterGoal !== undefined;
  if (current && !spaces.some((space) => 'at' in space)) return stored;
  return {
    ...rest,
    areas: areas ?? startAreas,
    categories: categories ?? startCategories,
    mainMeals: { ...mainMeals, breakfast: mainMeals.breakfast ?? startBreakfast({ mainMeals, snacks: rest.snacks }) },
    spaces: spaces.map(({ at, ...space }) => (at === undefined ? space : { ...space, preset: presets[at] })),
    drinks: drinks ?? Array.from({ length: glasses }, () => ({ kind: 'glass', ml: GLASS })),
    settings: { ...settings, waterGoal: settings.waterGoal ?? 6 * GLASS },
  };
}
