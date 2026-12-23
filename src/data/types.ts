export interface Space {
  id: string;
  name: string;
  /** How the space reads in a sentence, for example "at the office". Without it, the app uses "at" and the name. */
  at?: string;
}

export interface Food {
  id: string;
  name: string;
  spaceId: string;
  available: boolean;
}

/** Lunch and dinner only mark the day, so snacks fit around them. The app never suggests what to eat for them. */
export interface MainMeals {
  /** 24-hour times, such as "13:00". */
  lunch: string;
  dinner: string;
}

export interface Snack {
  id: 'morning' | 'afternoon';
  name: string;
  /** Set when the person picked a time. Without it, the time follows lunch and dinner. */
  ownTime?: string;
  /** Set when the person asked to be reminded later. */
  movedTo?: string;
  eaten: boolean;
}

export interface SnackIdea {
  title: string;
  /** Names of every food it needs. */
  foods: readonly string[];
}

export const areas = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Cardio'] as const;
export type Area = (typeof areas)[number];

/** Dates are local days, such as "2026-12-23". */
export interface Workout {
  id: string;
  date: string;
  time: string;
  areas: readonly Area[];
}

export interface Weight {
  date: string;
  kg: number;
}

/** Snacks eaten on a day before today. */
export interface PastDay {
  date: string;
  eaten: number;
  planned: number;
}

export interface Drink {
  kind: 'glass' | 'bottle';
  ml: number;
}

export interface Settings {
  /** Minutes before "Remind me" asks again. */
  remindMinutes: number;
  /** Minutes before a reminder counts as not answered. */
  missedAfter: number;
  extraAfterMissed: boolean;
  /** How long "Show another" hides an idea. */
  hideFor: 'suggestion' | 'day';
  askEvening: boolean;
  workoutGoal: number;
  /** Millilitres a day. */
  waterGoal: number;
  /** What the person's own bottle holds. */
  bottleMl?: number;
}

export interface AppData {
  /** The day that snacks, water and hidden ideas belong to. */
  day: string;
  spaces: readonly Space[];
  /** Always one of the spaces. It comes first, and each day starts there. */
  favouriteId: string;
  /** Where the person is now. */
  spaceId: string;
  foods: readonly Food[];
  mainMeals: MainMeals;
  snacks: readonly Snack[];
  /** Titles hidden for the rest of the day. */
  hiddenIdeas: readonly string[];
  /** Water since the day began, in the order it was added. */
  drinks: readonly Drink[];
  pastDays: readonly PastDay[];
  workouts: readonly Workout[];
  weights: readonly Weight[];
  settings: Settings;
}
