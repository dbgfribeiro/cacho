import type { PairingId } from './types';

/** What people may call each food, in English and Portuguese, without accents or capitals. */
const names = {
  bananas: ['bananas', 'banana'],
  peanuts: ['peanuts', 'amendoins', 'amendoim'],
  granolaBars: ['granola bars', 'granola bar', 'barras de granola', 'barra de granola', 'barras de cereais', 'barra de cereais'],
  apples: ['apples', 'apple', 'macas', 'maca'],
  milk: ['milk', 'leite'],
  yoghurt: ['yoghurt', 'yoghurts', 'yogurt', 'yogurts', 'iogurte', 'iogurtes'],
  cashews: ['cashews', 'cajus', 'caju'],
  crackers: ['crackers', 'cracker', 'bolachas', 'bolachas de agua e sal'],
  bread: ['bread', 'pao', 'pao de forma'],
  cheese: ['cheese', 'queijo'],
  eggs: ['eggs', 'egg', 'ovos', 'ovo'],
} as const;

export interface Pairing {
  id: PairingId;
  /** The possible names of each food it needs. */
  foods: readonly (readonly string[])[];
}

/** Foods that go well together. Single foods are suggested without being listed here. */
export const pairings: readonly Pairing[] = [
  { id: 'bananaPeanuts', foods: [names.bananas, names.peanuts] },
  { id: 'bananaGranola', foods: [names.bananas, names.granolaBars] },
  { id: 'applePeanuts', foods: [names.apples, names.peanuts] },
  { id: 'granolaMilk', foods: [names.granolaBars, names.milk] },
  { id: 'yoghurtGranola', foods: [names.yoghurt, names.granolaBars] },
  { id: 'appleCashews', foods: [names.apples, names.cashews] },
  { id: 'crackersPeanuts', foods: [names.crackers, names.peanuts] },
  { id: 'crackersMilk', foods: [names.crackers, names.milk] },
  { id: 'cheeseSandwich', foods: [names.bread, names.cheese] },
  { id: 'eggsToast', foods: [names.eggs, names.bread] },
];
