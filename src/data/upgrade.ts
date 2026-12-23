import { startAreas } from './areas';
import { startCategories } from './categories';
import type { AppData, Area, Category, Drink, Settings, Space } from './types';
import { GLASS } from './water';

type Stored = Omit<AppData, 'areas' | 'categories' | 'drinks' | 'settings' | 'spaces'> & {
  /** Before people could change them, everyone had the same ones. */
  areas?: readonly Area[];
  categories?: readonly Category[];
  drinks?: readonly Drink[];
  /** Before bottles, only the number of glasses was saved. */
  glasses?: number;
  settings: Omit<Settings, 'waterGoal'> & { waterGoal?: number };
  /** Before Portuguese, spaces named by the app carried their English wording. */
  spaces: readonly (Space & { at?: string })[];
};

const presets: Record<string, Space['preset']> = {
  'at home': 'home',
  'at the office': 'office',
  "at your parents' house": 'parents',
};

/** Brings data saved by an earlier version up to date. */
export function upgrade(stored: AppData): AppData {
  const { glasses = 0, areas, categories, drinks, spaces, settings, ...rest } = stored as Stored;
  if (areas && categories && drinks && settings.waterGoal !== undefined && !spaces.some((space) => 'at' in space)) return stored;
  return {
    ...rest,
    areas: areas ?? startAreas,
    categories: categories ?? startCategories,
    spaces: spaces.map(({ at, ...space }) => (at === undefined ? space : { ...space, preset: presets[at] })),
    drinks: drinks ?? Array.from({ length: glasses }, () => ({ kind: 'glass', ml: GLASS })),
    settings: { ...settings, waterGoal: settings.waterGoal ?? 6 * GLASS },
  };
}
