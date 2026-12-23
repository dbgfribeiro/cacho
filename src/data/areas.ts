import type { Area } from './types';

/** What everyone starts with. The ids were saved with workouts before people could add their own. */
export const startAreas: readonly Area[] = (['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Cardio'] as const).map((preset) => ({
  id: preset,
  name: preset,
  preset,
}));

/** Leaves out removed ones. Also for food categories. */
export const offered = <T extends { removed?: boolean }>(all: readonly T[]) => all.filter(({ removed }) => !removed);
