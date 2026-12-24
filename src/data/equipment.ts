import type { Space } from './types';

/** What people prepare snacks with, in the order the app shows it. The server knows these ids too. */
export const EQUIPMENT = ['stove', 'microwave', 'toaster', 'sandwichPress', 'blender', 'oven', 'airFryer', 'kettle'] as const;

export type Equipment = (typeof EQUIPMENT)[number];

/** Most homes have these. Any other space starts empty. */
const AT_HOME: readonly Equipment[] = ['stove', 'microwave', 'toaster'];

export const equipmentOf = ({ equipment, preset }: Pick<Space, 'equipment' | 'preset'>) => equipment ?? (preset === 'home' ? AT_HOME : []);

export const isEquipment = (value: unknown): value is Equipment => EQUIPMENT.some((id) => id === value);

/** The words of a recipe that needs a blender, in both languages. */
const BLENDED = /batid|\bbate\b|tritur|liquidific|varinha|smoothie|milkshake|\bblend/i;

/** Without the blender when the steps never use it, because the AI sometimes adds it to things that are only cut or mixed. Without steps nobody can tell, so it stays. */
export const reallyUsed = (uses: readonly Equipment[], title: string, steps: string) =>
  steps.trim() && !BLENDED.test(`${title} ${steps}`) ? uses.filter((id) => id !== 'blender') : uses;
