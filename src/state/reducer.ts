import { addDays, daysBetween } from '../data/dates';
import { fitsAround, sameName } from '../data/rules';
import type { AppData, Drink, Food, MainMeals, Settings, Snack, Space, Workout, Weight } from '../data/types';

export type Action =
  /** Does nothing when the day has not changed. */
  | { type: 'startDay'; day: string }
  /** Shows what the server has, for example after a change on another phone. */
  | { type: 'replace'; data: AppData }
  | { type: 'chooseSpace'; id: string }
  | { type: 'addSpace'; id: string; name: string }
  | { type: 'renameSpace'; id: string; name: string }
  | { type: 'removeSpace'; id: string }
  | { type: 'setFavourite'; id: string }
  | { type: 'addFood'; id: string; spaceId: string; name: string }
  | { type: 'editFood'; id: string; name: string }
  | { type: 'removeFood'; id: string }
  | { type: 'setAvailable'; id: string; available: boolean }
  /** Takes foods out of the current space. */
  | { type: 'markMissing'; names: readonly string[] }
  | { type: 'putAway'; items: readonly { name: string; spaceIds: readonly string[] }[] }
  | { type: 'eat'; snackId: Snack['id'] }
  | { type: 'moveSnack'; snackId: Snack['id']; to: string }
  /** Without a time, the snack goes back to the suggested one. */
  | { type: 'setSnackTime'; snackId: Snack['id']; time?: string }
  | { type: 'setMainMeals'; times: Partial<MainMeals> }
  | { type: 'hideIdea'; title: string }
  | { type: 'showIdeas' }
  | { type: 'drink'; drink: Drink }
  | { type: 'undoDrink' }
  | { type: 'logWorkout'; workout: Workout }
  | { type: 'logWeight'; weight: Weight }
  | { type: 'changeSettings'; settings: Partial<Settings> };

const edit = <T extends { id: string }>(all: readonly T[], id: string, change: Partial<T>) =>
  all.map((one) => (one.id === id ? { ...one, ...change } : one));

function putAway(foods: readonly Food[], name: string, spaceId: string): readonly Food[] {
  const existing = foods.find((food) => food.spaceId === spaceId && sameName(food.name, name));
  if (existing) return edit(foods, existing.id, { available: true });
  return [...foods, { id: `${spaceId}-${name}`, name, spaceId, available: true }];
}

export function reducer(data: AppData, action: Action): AppData {
  switch (action.type) {
    case 'startDay': {
      const days = daysBetween(data.day, action.day);
      if (days <= 0) return data;
      const eaten = data.snacks.filter((snack) => snack.eaten).length;
      // Days when the app was not opened count as days with nothing eaten.
      const past = Array.from({ length: days }, (_, i) => ({
        date: addDays(data.day, i),
        eaten: i === 0 ? eaten : 0,
        planned: data.snacks.length,
      }));
      return {
        ...data,
        day: action.day,
        spaceId: data.favouriteId,
        snacks: data.snacks.map((snack) => ({ ...snack, eaten: false, movedTo: undefined })),
        hiddenIdeas: [],
        drinks: [],
        pastDays: [...data.pastDays, ...past],
      };
    }
    case 'chooseSpace':
      return { ...data, spaceId: action.id };
    case 'addSpace':
      return { ...data, spaces: [...data.spaces, { id: action.id, name: action.name }], spaceId: action.id };
    case 'renameSpace':
      // The old wording, such as "at the office", no longer fits the new name.
      return { ...data, spaces: edit<Space>(data.spaces, action.id, { name: action.name, at: undefined }) };
    case 'removeSpace': {
      const spaces = data.spaces.filter(({ id }) => id !== action.id);
      const [first] = spaces;
      if (!first) return data;
      const favouriteId = data.favouriteId === action.id ? first.id : data.favouriteId;
      return {
        ...data,
        spaces,
        favouriteId,
        spaceId: data.spaceId === action.id ? favouriteId : data.spaceId,
        foods: data.foods.filter(({ spaceId }) => spaceId !== action.id),
      };
    }
    case 'replace':
      return action.data;
    case 'setFavourite':
      return { ...data, favouriteId: action.id };
    case 'addFood': {
      const { id, spaceId, name } = action;
      return { ...data, foods: [...data.foods, { id, spaceId, name, available: true }] };
    }
    case 'editFood':
      return { ...data, foods: edit<Food>(data.foods, action.id, { name: action.name }) };
    case 'removeFood':
      return { ...data, foods: data.foods.filter(({ id }) => id !== action.id) };
    case 'setAvailable':
      return { ...data, foods: edit<Food>(data.foods, action.id, { available: action.available }) };
    case 'markMissing':
      return {
        ...data,
        foods: data.foods.map((food) =>
          food.spaceId === data.spaceId && action.names.some((name) => sameName(name, food.name))
            ? { ...food, available: false }
            : food,
        ),
      };
    case 'putAway':
      return {
        ...data,
        foods: action.items.reduce<readonly Food[]>(
          (foods, { name, spaceIds }) => spaceIds.reduce((all, spaceId) => putAway(all, name, spaceId), foods),
          data.foods,
        ),
      };
    case 'eat':
      return { ...data, snacks: edit<Snack>(data.snacks, action.snackId, { eaten: true }) };
    case 'moveSnack':
      return { ...data, snacks: edit<Snack>(data.snacks, action.snackId, { movedTo: action.to }) };
    case 'setSnackTime':
      return { ...data, snacks: edit<Snack>(data.snacks, action.snackId, { ownTime: action.time, movedTo: undefined }) };
    case 'setMainMeals': {
      const mainMeals = { ...data.mainMeals, ...action.times };
      // A time the person picked stays, unless it now falls on the wrong side of a meal.
      const snacks = data.snacks.map((snack) => ({
        ...snack,
        movedTo: undefined,
        ownTime: snack.ownTime && fitsAround(snack.id, snack.ownTime, mainMeals) ? snack.ownTime : undefined,
      }));
      return { ...data, mainMeals, snacks };
    }
    case 'hideIdea':
      return { ...data, hiddenIdeas: [...data.hiddenIdeas, action.title] };
    case 'showIdeas':
      return { ...data, hiddenIdeas: [] };
    case 'drink':
      return { ...data, drinks: [...data.drinks, action.drink] };
    case 'undoDrink':
      return { ...data, drinks: data.drinks.slice(0, -1) };
    case 'logWorkout':
      return { ...data, workouts: [...data.workouts, action.workout] };
    case 'logWeight':
      // One weight a day: a second one corrects the first.
      return {
        ...data,
        weights: [...data.weights.filter(({ date }) => date !== action.weight.date), action.weight].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
      };
    case 'changeSettings':
      return { ...data, settings: { ...data.settings, ...action.settings } };
  }
}
