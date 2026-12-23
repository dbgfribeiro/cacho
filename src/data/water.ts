import type { Drink } from './types';

/** An average glass. */
export const GLASS = 250;

/** Away from the usual meals and snacks. */
export const WATER_TIMES: readonly string[] = ['09:30', '11:30', '15:00', '18:00'];

export const totalMl = (drinks: readonly Drink[]) => drinks.reduce((sum, { ml }) => sum + ml, 0);

/** How full each glass of the goal is, from 0 to 1. A bottle can fill part of one. */
export const glassLevels = (total: number, goal: number) =>
  Array.from({ length: Math.ceil(goal / GLASS) }, (_, i) => Math.min(1, Math.max(0, total / GLASS - i)));

/** Reads millilitres, such as "750", or litres, such as "0,75". Returns undefined when it cannot be a bottle. */
export function parseBottle(text: string) {
  if (!/^\d+([.,]\d+)?$/.test(text.trim())) return undefined;
  const typed = Number(text.trim().replace(',', '.'));
  const ml = Math.round(typed < 10 ? typed * 1000 : typed);
  return ml >= 100 && ml <= 5000 ? ml : undefined;
}
