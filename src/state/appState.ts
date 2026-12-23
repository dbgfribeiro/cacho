import { createContext, use } from 'react';
import type { Food, Meal, Space } from '../data/types';

export interface AppState {
  spaces: readonly Space[];
  space: Space;
  foods: readonly Food[];
  meals: readonly Meal[];
  glasses: number;
  chooseSpace: (id: string) => void;
  setAvailable: (foodId: string, available: boolean) => void;
  /** Takes foods out of the current space, by name. */
  markMissing: (names: readonly string[]) => void;
  eat: (mealId: string) => void;
  /** Moves the reminder and returns the new time. */
  remindAgain: (meal: Meal) => string;
  addGlass: () => void;
  /** Shows a short message at the top of the screen. */
  notify: (text: string) => void;
}

export const AppStateContext = createContext<AppState | null>(null);

export function useAppState() {
  const state = use(AppStateContext);
  if (!state) throw new Error('useAppState needs an AppStateProvider above it');
  return state;
}
