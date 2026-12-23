import type { AppData, Drink, Settings } from './types';

/** An average glass. */
export const GLASS = 250;

export const totalMl = (drinks: readonly Drink[]) => drinks.reduce((sum, { ml }) => sum + ml, 0);

/** Such as "2 glasses and 1 bottle". */
export function drinksText(drinks: readonly Drink[]) {
  const count = (kind: Drink['kind'], one: string, many: string) => {
    const n = drinks.filter((drink) => drink.kind === kind).length;
    return n > 0 ? [`${String(n)} ${n === 1 ? one : many}`] : [];
  };
  return [...count('glass', 'glass', 'glasses'), ...count('bottle', 'bottle', 'bottles')].join(' and ') || 'Nothing yet';
}

/** 1250 becomes "1.25". */
export const litres = (ml: number) => String(Math.round(ml / 10) / 100);

/** Reads millilitres, such as "750", or litres, such as "0,75". Returns undefined when it cannot be a bottle. */
export function parseBottle(text: string) {
  if (!/^\d+([.,]\d+)?$/.test(text.trim())) return undefined;
  const typed = Number(text.trim().replace(',', '.'));
  const ml = Math.round(typed < 10 ? typed * 1000 : typed);
  return ml >= 100 && ml <= 5000 ? ml : undefined;
}

type Stored = Omit<AppData, 'drinks' | 'settings'> & {
  drinks?: readonly Drink[];
  /** Before bottles, only the number of glasses was saved. */
  glasses?: number;
  settings: Omit<Settings, 'waterGoal'> & { waterGoal?: number };
};

/** Brings data saved by an earlier version up to date. */
export function upgrade(stored: AppData): AppData {
  const { glasses = 0, drinks, ...rest } = stored as Stored;
  if (drinks && rest.settings.waterGoal !== undefined) return stored;
  return {
    ...rest,
    drinks: drinks ?? Array.from({ length: glasses }, () => ({ kind: 'glass', ml: GLASS })),
    settings: { ...rest.settings, waterGoal: rest.settings.waterGoal ?? 6 * GLASS },
  };
}
