import type { Drink } from './types';

/** An average glass. */
export const GLASS = 250;

export const totalMl = (drinks: readonly Drink[]) => drinks.reduce((sum, { ml }) => sum + ml, 0);

/** Reads millilitres, such as "750", or litres, such as "0,75". Returns undefined when it cannot be a bottle. */
export function parseBottle(text: string) {
  if (!/^\d+([.,]\d+)?$/.test(text.trim())) return undefined;
  const typed = Number(text.trim().replace(',', '.'));
  const ml = Math.round(typed < 10 ? typed * 1000 : typed);
  return ml >= 100 && ml <= 5000 ? ml : undefined;
}
