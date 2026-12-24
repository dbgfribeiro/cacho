import type { Space } from './types';

/** What people prepare snacks with, in the order the app shows it. The server knows these ids too. */
export const EQUIPMENT = ['stove', 'microwave', 'toaster', 'sandwichPress', 'blender', 'oven', 'airFryer', 'kettle'] as const;

export type Equipment = (typeof EQUIPMENT)[number];

/** Most homes have these. Any other space starts empty. */
const AT_HOME: readonly Equipment[] = ['stove', 'microwave', 'toaster'];

export const equipmentOf = ({ equipment, preset }: Pick<Space, 'equipment' | 'preset'>) => equipment ?? (preset === 'home' ? AT_HOME : []);

export const isEquipment = (value: unknown): value is Equipment => EQUIPMENT.some((id) => id === value);

/** What a Portuguese recipe says when it needs each of these. Eggs always need heat, however the steps put it. */
const WORDS: Readonly<Partial<Record<Equipment, RegExp>>> = {
  stove: /fogão|frigideira|\blume|tacho|panela|\bcoz|ferv|\bfrit|\bfrig|estrelad|escalf|mexid|omelet|salte|refog|grelh|\bassa|dour|aquec|quente|morn|derret|\bpapas|panquec|crepe|\bovos?\b/i,
  toaster: /\btorr|\btost(?!adeira)|aquec|quente/i,
  blender: /batid|\bbate\b|tritur|liquidific|blender|varinha|smoothie|milkshake/i,
};

const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}]+/u);

/**
 * Without the equipment that the Portuguese title and steps never use, because the AI sometimes adds it to things that are only cut or mixed.
 * The names of the foods do not count: "Tostas" come ready from the shop. Without steps nobody can tell, so everything stays.
 */
export function reallyUsed(uses: readonly Equipment[], foods: readonly string[], title: string, steps: string) {
  if (!steps.trim()) return uses;
  const names = foods.flatMap(wordsOf).filter((word) => !/^ovos?$/.test(word));
  const recipe = wordsOf(`${title} ${steps}`).filter((word) => !names.includes(word)).join(' ');
  return uses.filter((id) => WORDS[id]?.test(recipe) ?? true);
}

/** Steps that cannot be done cold. Only what people do or do it with, because "ovo cozido" and "tosta" can be ready already. */
const HEATING =
  /\bcoz+(?:e|er|inha|inhar)\b|\bferve|\bfrita(?:r)?\b|\bgrelha(?:r)?\b|\bassa(?:r)?\b|\baquec|\bderrete(?:r)?\b|\btorra(?:r)?\b|\btosta o pão|\bmexe os? ovos?\b|\bestrela(?:r)? os?\b|\bescalfa(?:r)?\b|\bsalteia|\brefoga(?:r)?\b|\bdoura(?:r)?\b|\bomeletes?\b|\blume\b|fogão|frigideira|\btacho|\bpanela|micro ?ondas|\bforno|torradeira|tostadeira|chaleira/i;

/** Whether the Portuguese steps need heat and there is nothing to make it with, because the AI sometimes boils eggs where there is no stove. */
export const cannotHeat = (uses: readonly Equipment[], steps: string) => uses.every((id) => id === 'blender') && HEATING.test(wordsOf(steps).join(' '));
