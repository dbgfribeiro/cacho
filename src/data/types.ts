export interface Space {
  id: string;
  name: string;
  /** How the space reads in a sentence, for example "at the office". */
  at: string;
}

export interface Food {
  id: string;
  name: string;
  spaceId: string;
  available: boolean;
}

export type MealKind = 'snack' | 'main';

export interface Meal {
  id: string;
  name: string;
  kind: MealKind;
  /** 24-hour time, such as "13:00". */
  time: string;
  /** Set when the person asked to be reminded later. */
  movedTo?: string;
  eaten: boolean;
}

export interface MealIdea {
  title: string;
  kind: MealKind;
  /** Names of every food it needs. */
  foods: readonly string[];
}
