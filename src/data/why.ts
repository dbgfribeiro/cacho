import { kindOf, type Kind } from './kinds';
import type { Food } from './types';

/** What a food is good for, in words the app can stand behind. Never numbers: nobody tells the app how much there is. */
export type Benefit = 'energy' | 'dairy' | 'protein' | 'pulses' | 'starch' | 'fruit';

/** From the sources in Settings > How it works. The other kinds have nothing worth saying, or it depends on the brand. */
const GIVES: Partial<Record<Kind, Benefit>> = {
  nuts: 'energy', nutButter: 'energy', seeds: 'energy', avocado: 'energy',
  milk: 'dairy', yoghurt: 'dairy', cheese: 'dairy',
  egg: 'protein', fish: 'protein', chicken: 'protein', coldCut: 'protein', whey: 'protein',
  hummus: 'pulses',
  bread: 'starch', toast: 'starch', cracker: 'starch', riceCake: 'starch', oats: 'starch', cereal: 'starch',
  banana: 'fruit', orchard: 'fruit', berries: 'fruit', fruit: 'fruit', dried: 'fruit', vegetable: 'fruit', tomato: 'fruit',
};

/** Drinks and yoghurts made from plants do not always have what milk has. */
const FROM_PLANTS = /aveia|am[eê]ndoa|soja|arroz|c[oô]co|vegetal|vegan|\boat|almond|\bsoya?\b|\brice\b|coconut|plant/i;

/** What a food gives, or undefined when there is nothing sure to say. */
export function benefitOf(food: Pick<Food, 'name' | 'category' | 'suggested'>) {
  const benefit = GIVES[kindOf(food)];
  return benefit === 'dairy' && FROM_PLANTS.test(food.name) ? undefined : benefit;
}
