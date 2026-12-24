import { offered } from '../data/areas';
import { OTHER } from '../data/categories';
import { addDays, daysBetween } from '../data/dates';
import { equipmentOf, type Equipment } from '../data/equipment';
import { fitsAround, sameName } from '../data/rules';
import { totalMl } from '../data/water';
import type { AppData, Area, Category, Drink, EatenIdea, Food, Learned, Look, MainMeals, Settings, Snack, Space, Workout, Weight } from '../data/types';

type Ate = Pick<EatenIdea, 'id' | 'foods'>;

export type Action =
  /** Does nothing when the day has not changed. */
  | { type: 'startDay'; day: string }
  | { type: 'chooseSpace'; id: string }
  | ({ type: 'addSpace' } & Space)
  | { type: 'renameSpace'; id: string; name: string }
  | { type: 'setEquipment'; id: string; equipment: readonly Equipment[] }
  | { type: 'removeSpace'; id: string }
  | { type: 'setFavourite'; id: string }
  /** The icon and category go to every food with that name, whatever the space. */
  | ({ type: 'addFood'; id: string; spaceId: string; name: string } & Look)
  | ({ type: 'editFood'; id: string; name: string } & Look)
  | { type: 'removeFood'; id: string }
  | { type: 'setAvailable'; id: string; available: boolean }
  /** Takes foods out of the current space. */
  | { type: 'markMissing'; names: readonly string[] }
  /** Takes foods off the shopping list, and out of the spaces where they ran out. */
  | { type: 'removeMissing'; names: readonly string[] }
  | { type: 'putAway'; items: readonly { name: string; spaceIds: readonly string[] }[] }
  /** With the suggestion, when the person saw one. */
  | { type: 'eat'; snackId: Snack['id']; idea?: Ate }
  /** Takes back "eaten". */
  | { type: 'undoEat'; snackId: Snack['id'] }
  | { type: 'moveSnack'; snackId: Snack['id']; to: string }
  /** Without a time, the snack goes back to the suggested one. */
  | { type: 'setSnackTime'; snackId: Snack['id']; time?: string }
  | { type: 'setMainMeals'; times: Partial<MainMeals> }
  /** Adds or removes the snack after dinner. */
  | { type: 'setNightSnack'; on: boolean }
  /** What the AI answered about the foods in a space. */
  | { type: 'learnIdeas'; spaceId: string; learned: Learned }
  | { type: 'hideIdea'; id: string }
  | { type: 'showIdeas' }
  | { type: 'drink'; drink: Drink }
  | { type: 'undoDrink' }
  /** With the id of a removed area, brings that one back. */
  | { type: 'addArea'; id: string; name: string }
  | { type: 'removeArea'; id: string }
  /** The same for food categories. */
  | { type: 'addCategory'; id: string; name: string }
  | { type: 'removeCategory'; id: string }
  | { type: 'logWorkout'; workout: Workout }
  | { type: 'removeWorkout'; id: string }
  /** Without a time, there is no workout that day. */
  | { type: 'planWorkout'; date: string; time?: string }
  /** Food before or after today's workout. */
  | { type: 'eatForWorkout'; when: 'before' | 'after'; idea?: Ate }
  | { type: 'logWeight'; weight: Weight }
  /** The first space with foods becomes the favourite, unless the person is in another one with foods. */
  | { type: 'finishSetup' }
  | { type: 'changeSettings'; settings: Partial<Settings> };

/** What the AI picked for the same food in any space. */
const suggestedFor = (foods: readonly Food[], name: string) => foods.find((food) => food.suggested && sameName(food.name, name))?.suggested;

const withLook = (foods: readonly Food[], name: string, { icon, category }: Look) =>
  foods.map((food) => (sameName(food.name, name) ? { ...food, icon, category } : food));

const edit = <T extends { id: string }>(all: readonly T[], id: string, change: Partial<T>) =>
  all.map((one) => (one.id === id ? { ...one, ...change } : one));

/** With the id of a removed one, brings it back. */
const addOrRestore = <T extends { id: string; removed?: boolean }>(all: readonly T[], { id, name }: { id: string; name: string }) =>
  all.some((one) => one.id === id) ? all.map((one) => (one.id === id ? { ...one, removed: undefined } : one)) : [...all, { id, name }];

function putAway(foods: readonly Food[], name: string, spaceId: string): readonly Food[] {
  const existing = foods.find((food) => food.spaceId === spaceId && sameName(food.name, name));
  if (existing) return edit(foods, existing.id, { available: true });
  const { icon, category } = foods.find((food) => sameName(food.name, name)) ?? {};
  return [...foods, { id: `${spaceId}-${name}`, name, spaceId, available: true, icon, category, suggested: suggestedFor(foods, name) }];
}

/** Long enough to compare with the weight, without growing for ever. */
const KEEP_DAYS = 90;

/** Keeps what was eaten, one for each snack of a day. */
export function rememberIdea(data: AppData, date: string, about: EatenIdea['about'], idea?: Ate): AppData {
  if (!idea) return data;
  const kept = forgetIdea(data, date, about).eatenIdeas ?? [];
  const { id, foods } = idea;
  return { ...data, eatenIdeas: [...kept.filter((one) => daysBetween(one.date, data.day) < KEEP_DAYS), { date, about, id, foods }] };
}

export function forgetIdea(data: AppData, date: string, about: EatenIdea['about']): AppData {
  if (!data.eatenIdeas) return data;
  return { ...data, eatenIdeas: data.eatenIdeas.filter((one) => one.date !== date || one.about !== about) };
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
        waterMl: i === 0 ? totalMl(data.drinks) : 0,
      }));
      return {
        ...data,
        day: action.day,
        spaceId: data.favouriteId,
        snacks: data.snacks.map((snack) => ({ ...snack, eaten: false, movedTo: undefined })),
        hiddenIdeas: [],
        drinks: [],
        plans: data.plans?.filter(({ date }) => date >= action.day),
        pastDays: [...data.pastDays, ...past],
      };
    }
    case 'chooseSpace':
      return { ...data, spaceId: action.id };
    case 'addSpace':
      return { ...data, spaces: [...data.spaces, { id: action.id, name: action.name, preset: action.preset }], spaceId: action.id };
    case 'renameSpace':
      // From now on it keeps this name in every language, and the equipment it had.
      return {
        ...data,
        spaces: data.spaces.map((space) =>
          space.id === action.id ? { ...space, name: action.name, preset: undefined, equipment: equipmentOf(space) } : space,
        ),
      };
    case 'setEquipment':
      return { ...data, spaces: edit<Space>(data.spaces, action.id, { equipment: action.equipment }) };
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
    case 'setFavourite':
      return { ...data, favouriteId: action.id };
    case 'addFood': {
      const { id, spaceId, name } = action;
      return { ...data, foods: withLook([...data.foods, { id, spaceId, name, available: true, suggested: suggestedFor(data.foods, name) }], name, action) };
    }
    case 'editFood':
      return { ...data, foods: withLook(edit<Food>(data.foods, action.id, { name: action.name, suggested: suggestedFor(data.foods, action.name) }), action.name, action) };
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
    case 'removeMissing':
      return {
        ...data,
        foods: data.foods.filter((food) => food.available || !action.names.some((name) => sameName(name, food.name))),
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
      return {
        ...rememberIdea(data, data.day, action.snackId, action.idea),
        snacks: edit<Snack>(data.snacks, action.snackId, { eaten: true }),
      };
    case 'undoEat':
      return { ...forgetIdea(data, data.day, action.snackId), snacks: edit<Snack>(data.snacks, action.snackId, { eaten: false }) };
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
    case 'setNightSnack': {
      if (action.on === data.snacks.some(({ id }) => id === 'night')) return data;
      const others = data.snacks.filter(({ id }) => id !== 'night');
      return { ...data, snacks: action.on ? [...others, { id: 'night', name: 'Evening snack', eaten: false }] : others };
    }
    case 'learnIdeas': {
      if (!data.spaces.some(({ id }) => id === action.spaceId)) return data;
      // Forgets the spaces that are gone.
      const kept = Object.entries(data.learned ?? {}).filter(([spaceId]) => data.spaces.some(({ id }) => id === spaceId));
      const { looks = [], ...learned } = action.learned;
      const foods = data.foods.map((food) => {
        const look = looks.find(({ name }) => sameName(name, food.name));
        // The first answer stays, so that a food does not move each time another space is asked about.
        const { icon = look?.icon, category = look?.category } = food.suggested ?? {};
        return look ? { ...food, suggested: { icon, category } } : food;
      });
      return { ...data, foods, learned: { ...Object.fromEntries(kept), [action.spaceId]: learned } };
    }
    case 'hideIdea':
      return { ...data, hiddenIdeas: [...data.hiddenIdeas, action.id] };
    case 'showIdeas':
      return { ...data, hiddenIdeas: [] };
    case 'drink':
      return { ...data, drinks: [...data.drinks, action.drink] };
    case 'undoDrink':
      return { ...data, drinks: data.drinks.slice(0, -1) };
    case 'addArea':
      return { ...data, areas: addOrRestore(data.areas, action) };
    case 'removeArea':
      return offered(data.areas).length > 1 ? { ...data, areas: edit<Area>(data.areas, action.id, { removed: true }) } : data;
    case 'addCategory':
      return { ...data, categories: addOrRestore(data.categories, action) };
    case 'removeCategory':
      return action.id === OTHER ? data : { ...data, categories: edit<Category>(data.categories, action.id, { removed: true }) };
    case 'logWorkout':
      // The plan for that day came true.
      return {
        ...data,
        workouts: [...data.workouts, action.workout],
        plans: data.plans?.filter(({ date }) => date !== action.workout.date),
      };
    case 'removeWorkout':
      return { ...data, workouts: data.workouts.filter(({ id }) => id !== action.id) };
    case 'planWorkout': {
      const { date, time } = action;
      return { ...data, plans: [...(data.plans ?? []).filter((plan) => plan.date !== date), { date, time }] };
    }
    case 'eatForWorkout': {
      const known = rememberIdea(data, data.day, action.when, action.idea);
      if (action.when === 'before')
        return { ...known, plans: data.plans?.map((plan) => (plan.date === data.day ? { ...plan, ateBefore: true } : plan)) };
      return { ...known, workouts: data.workouts.map((workout) => (workout.date === data.day ? { ...workout, ateAfter: true } : workout)) };
    }
    case 'logWeight':
      // One weight a day: a second one corrects the first.
      return {
        ...data,
        weights: [...data.weights.filter(({ date }) => date !== action.weight.date), action.weight].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
      };
    case 'finishSetup': {
      const { needsSetup, ...rest } = data;
      if (!needsSetup) return data;
      // Leaves out spaces that were only looked at. The ones the person named stay.
      const used = data.spaces.filter(({ id, preset }) => !preset || data.foods.some(({ spaceId }) => spaceId === id));
      const spaces = used.length > 0 ? used : data.spaces.filter(({ id }) => id === data.spaceId);
      const favouriteId = spaces.find(({ id }) => id === data.spaceId)?.id ?? spaces[0]?.id ?? data.favouriteId;
      return { ...rest, spaces, favouriteId, spaceId: favouriteId };
    }
    case 'changeSettings':
      return { ...data, settings: { ...data.settings, ...action.settings } };
  }
}
