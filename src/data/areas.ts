import type { Area } from './types';

/** What everyone starts with. The ids were saved with workouts before people could add their own. */
export const startAreas: readonly Area[] = (['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Cardio'] as const).map((preset) => ({
  id: preset,
  name: preset,
  preset,
}));

export const offered = (areas: readonly Area[]) => areas.filter(({ removed }) => !removed);
