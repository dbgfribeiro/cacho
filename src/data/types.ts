import type { en } from '../i18n/en';
import type { Equipment } from './equipment';

export interface Space {
  id: string;
  name: string;
  /** Set while a space has the name the app gave it. That name follows the language. */
  preset?: 'home' | 'office' | 'parents';
  /** What there is to prepare snacks with. Missing until the person chooses, see `equipmentOf`. */
  equipment?: readonly Equipment[];
}

export interface Food {
  id: string;
  name: string;
  spaceId: string;
  available: boolean;
  /** Set when the person picked them. They always win. */
  icon?: string;
  category?: string;
  /** What the AI picked. Until it answers, or without one, the app guesses from the name. */
  suggested?: Look;
}

/** The icon and category of a food. */
export interface Look {
  icon?: string;
  category?: string;
}

/** Such as fruit or drinks. Works like an area to train. */
export interface Category {
  id: string;
  name: string;
  preset?: CategoryPreset;
  removed?: boolean;
}

export type CategoryPreset = keyof typeof en.categories;

/** Main meals only mark the day, so snacks fit around them. The app never suggests what to eat for them. */
export interface MainMeals {
  /** 24-hour times, such as "13:00". */
  breakfast: string;
  lunch: string;
  dinner: string;
}

export interface Snack {
  /** The night one is only there when the person asks for it. */
  id: 'morning' | 'afternoon' | 'night';
  /** Saved in English. The app shows the name for the current language. */
  name: string;
  /** Set when the person picked a time. Without it, the time follows the main meals. */
  ownTime?: string;
  /** Set when the person asked to be reminded later. */
  movedTo?: string;
  eaten: boolean;
}

export interface SnackIdea {
  id: string;
  /** How the title puts the foods together. Missing for a food on its own. */
  join?: 'with' | 'and';
  /** Every food it needs, as the person named it. */
  foods: readonly string[];
  /** Set when the AI named it, because it can say how to make it, such as "Ovo cozido". */
  title?: Dish['title'];
  /** Only for the AI's ideas that take some preparation. */
  how?: Preparation & Pick<Dish, 'uses'>;
}

/** A suggestion the person ate. Missing when a snack is logged without opening its suggestion, because nobody knows what it was. */
export interface EatenIdea {
  date: string;
  about: Snack['id'] | 'before' | 'after';
  /** The id of the idea. */
  id: string;
  /** Every food it had, with the small extra. */
  foods: readonly string[];
}

export interface Preparation {
  minutes: number;
  steps: Dish['title'];
}

/** Something simple to make with foods in a space. */
export interface Dish {
  foods: readonly string[];
  title: Readonly<Record<'en' | 'pt', string>>;
  /** What it takes to prepare it. */
  uses: readonly Equipment[];
  /** How to make it, in one or two sentences. Missing when there is nothing to prepare. */
  how?: Preparation;
}

/** What the AI answered about the foods in a space. */
export interface Learned {
  /** What there was to prepare them with. Missing in older answers, so the app asks again. */
  equipment?: readonly Equipment[];
  /** The foods it was asked about. */
  asked: readonly string[];
  /** The ones that are fine on their own. */
  alone: readonly string[];
  /** Set when it was also asked how to make them. Missing in older answers, so the app asks again. */
  withSteps?: true;
  /** Which instructions the AI had. Another number, or none, makes the app ask again. */
  instructions?: number;
  /** Best first. Missing in older answers. */
  dishes?: readonly Dish[];
  /** How to show each food. It goes to the foods, and is not kept here. */
  looks?: readonly (Look & { name: string })[];
}

/** Something to train, such as arms or swimming. */
export interface Area {
  id: string;
  name: string;
  /** Set for the ones the app starts with. Their names follow the language. */
  preset?: keyof typeof en.areas;
  /** No longer offered, but kept so past workouts still have a name. */
  removed?: boolean;
}

/** Dates are local days, such as "2026-12-23". */
export interface Workout {
  id: string;
  date: string;
  time: string;
  /** Ids. */
  areas: readonly string[];
  /** Set after eating what the app suggested because of it. */
  ateAfter?: boolean;
}

/** The answer to "Training tomorrow?" for one day. */
export interface WorkoutPlan {
  date: string;
  /** Missing after "no" or "not sure yet", so the app does not ask again. */
  time?: string;
  /** Set after eating what the app suggested for it. */
  ateBefore?: boolean;
}

export interface Weight {
  date: string;
  kg: number;
}

/** What was eaten and drunk on a day before today. */
export interface PastDay {
  date: string;
  eaten: number;
  planned: number;
  /** Missing on days saved before the app kept it. */
  waterMl?: number;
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
  /** Offers one more food with every snack, and not only with a small one in the afternoon. */
  alwaysBoost?: boolean;
  /** The last tip about the weight that got an answer, so it does not come back for a while. */
  weightTip?: { about: 'steady' | 'down'; date: string };
  /** How long "Show another" hides an idea. */
  hideFor: 'suggestion' | 'day';
  askEvening: boolean;
  workoutGoal: number;
  /** Millilitres a day. */
  waterGoal: number;
  /** In kilos. Only when the person wants one. */
  weightGoal?: number;
  /** Off until the person turns it on. */
  remindWater?: boolean;
  /** Without these, the usual times. */
  waterTimes?: readonly string[];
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
  /** By the id of the space. */
  learned?: Readonly<Record<string, Learned>>;
  categories: readonly Category[];
  mainMeals: MainMeals;
  snacks: readonly Snack[];
  /** Ids of ideas hidden for the rest of the day. */
  hiddenIdeas: readonly string[];
  /** Water since the day began, in the order it was added. */
  drinks: readonly Drink[];
  pastDays: readonly PastDay[];
  /** What was eaten in the last months, to suggest something different next. Missing until the first one. */
  eatenIdeas?: readonly EatenIdea[];
  areas: readonly Area[];
  workouts: readonly Workout[];
  /** For today and tomorrow. */
  plans?: readonly WorkoutPlan[];
  weights: readonly Weight[];
  settings: Settings;
  /** Set on a new account, until the first-time setup is done. */
  needsSetup?: boolean;
  /** Ids of the last saves, so a phone knows which of its own arrived. */
  saves?: readonly string[];
}
