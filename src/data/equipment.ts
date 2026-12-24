import type { Space } from './types';

/** What people prepare snacks with, in the order the app shows it. The server knows these ids too. */
export const EQUIPMENT = ['stove', 'microwave', 'toaster', 'sandwichPress', 'blender', 'oven', 'airFryer', 'kettle'] as const;

export type Equipment = (typeof EQUIPMENT)[number];

/** Most homes have these. Any other space starts empty. */
const AT_HOME: readonly Equipment[] = ['stove', 'microwave', 'toaster'];

export const equipmentOf = ({ equipment, preset }: Pick<Space, 'equipment' | 'preset'>) => equipment ?? (preset === 'home' ? AT_HOME : []);

export const isEquipment = (value: unknown): value is Equipment => EQUIPMENT.some((id) => id === value);
