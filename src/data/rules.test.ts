import { describe, expect, it } from 'vitest';
import { reducer } from '../state/reducer';
import { daysBetween, weekOf } from './dates';
import { addMinutes, dayProgress, favouriteFirst, daysSinceTrained, extraFor, isSkipped, isUnanswered, laterTime, mealNow, nextSnack, parseWeight, recentWeights, shoppingList, snacksOver, weekLog, weightScale, snackTime, workoutsInWeek } from './rules';
import type { AppData } from './types';
import { upgrade } from './upgrade';
import { offered } from './areas';
import { ideasFor } from './ideas';
import { sampleData } from './sample';
import { starterData } from './starter';

const today = '2026-12-23'; // A Wednesday.
const data = sampleData(today);

describe('stock and shopping', () => {
  it('only changes the current space', () => {
    const without = reducer(data, { type: 'markMissing', names: ['Granola bars'] });
    const bars = without.foods.filter(({ name }) => name === 'Granola bars');
    expect(bars.map(({ spaceId, available }) => [spaceId, available])).toEqual([['office', false], ['home', true]]);
  });

  it('lists a food once, with every space where it is missing', () => {
    expect(shoppingList(data.foods)).toContainEqual({ name: 'Cashews', spaceIds: ['office', 'home'] });
  });

  it('puts food back only in the chosen spaces', () => {
    const after = reducer(data, { type: 'putAway', items: [{ name: 'Cashews', spaceIds: ['home'] }] });
    expect(shoppingList(after.foods)).toContainEqual({ name: 'Cashews', spaceIds: ['office'] });
  });

  it('deletes a food from the list, but not where there is still some', () => {
    const after = reducer(data, { type: 'removeMissing', names: ['bananas', 'Cashews'] });
    expect(shoppingList(after.foods).map(({ name }) => name)).toEqual(['Yoghurt', 'Milk']);
    expect(after.foods.filter(({ name }) => name === 'Bananas')).toEqual([expect.objectContaining({ spaceId: 'office', available: true })]);
    expect(after.foods.some(({ name }) => name === 'Cashews')).toBe(false);
  });

  it('adds food to a space that never had it', () => {
    const after = reducer(data, { type: 'putAway', items: [{ name: 'Cashews', spaceIds: ['parents'] }] });
    expect(after.foods).toContainEqual(expect.objectContaining({ name: 'Cashews', spaceId: 'parents', available: true }));
  });

  it('removes a space with its foods, but never the last one', () => {
    let state = reducer(data, { type: 'removeSpace', id: 'office' });
    expect(state.spaceId).toBe('home');
    expect(state.foods.some(({ spaceId }) => spaceId === 'office')).toBe(false);
    state = reducer(reducer(state, { type: 'removeSpace', id: 'home' }), { type: 'removeSpace', id: 'parents' });
    expect(state.spaces.map(({ id }) => id)).toEqual(['parents']);
  });
});

describe('a new account', () => {
  it('starts with one empty space and the suggested snack times', () => {
    const start = starterData(today);
    expect(ideasFor(start)).toEqual([]);
    expect(start.snacks.map((snack) => snackTime(snack, start.mainMeals))).toEqual(['10:30', '16:30']);
    expect(weekLog(start, today).reduce((sum, { eaten }) => sum + eaten, 0)).toBe(0);
  });

  it('finishes the setup in the space that was chosen, without the ones only looked at', () => {
    const start = starterData(today);
    const office = reducer(start, { type: 'addSpace', id: 'work', name: 'Office', preset: 'office' });
    const stocked = reducer(office, { type: 'addFood', id: 'f1', spaceId: 'work', name: 'Bananas' });
    const done = reducer(stocked, { type: 'finishSetup' });
    expect(done).toMatchObject({ favouriteId: 'work', spaceId: 'work', spaces: [{ id: 'work' }] });
    expect(done).not.toHaveProperty('needsSetup');
    // Nothing chosen: the space on screen stays.
    expect(reducer(office, { type: 'finishSetup' }).spaces.map(({ id }) => id)).toEqual(['work']);
    // A space the person named stays, even when empty.
    const named = reducer(stocked, { type: 'addSpace', id: 'gym', name: 'Gym' });
    expect(reducer(named, { type: 'finishSetup' }).spaces.map(({ id }) => id)).toEqual(['work', 'gym']);
  });

  it('changes nothing when someone repeats the setup', () => {
    expect(reducer(data, { type: 'finishSetup' })).toBe(data);
  });
});

describe('what was eaten', () => {
  const idea = { id: 'Bananas + Peanuts', foods: ['Bananas', 'Peanuts', 'Milk'] };
  const ate = reducer(data, { type: 'eat', snackId: 'afternoon', idea });

  it('is kept once for each snack, and taken back with it', () => {
    expect(ate.eatenIdeas).toEqual([{ date: today, about: 'afternoon', ...idea }]);
    expect(reducer(ate, { type: 'eat', snackId: 'afternoon', idea }).eatenIdeas).toHaveLength(1);
    expect(reducer(ate, { type: 'undoEat', snackId: 'afternoon' }).eatenIdeas).toEqual([]);
    expect(reducer(data, { type: 'eatForWorkout', when: 'after', idea }).eatenIdeas).toEqual([{ date: today, about: 'after', ...idea }]);
  });

  it('is unknown when the snack is logged without its suggestion', () => {
    expect(reducer(data, { type: 'eat', snackId: 'afternoon' })).not.toHaveProperty('eatenIdeas');
  });

  it('is forgotten after 90 days', () => {
    const later = (day: string) => reducer(reducer(ate, { type: 'startDay', day }), { type: 'eat', snackId: 'morning', idea }).eatenIdeas;
    expect(later('2027-03-22')).toHaveLength(2);
    expect(later('2027-03-23')).toHaveLength(1);
  });
});

describe('favourite space and new days', () => {
  const names = (state = data) => favouriteFirst(state).map(({ id }) => id);
  const favourite = reducer(data, { type: 'setFavourite', id: 'parents' });

  it('puts the favourite first and leaves the current space alone', () => {
    expect(names()).toEqual(['office', 'home', 'parents']);
    expect(names(favourite)).toEqual(['parents', 'office', 'home']);
    expect(favourite.spaceId).toBe('office');
  });

  it('starts each day in the favourite', () => {
    const tomorrow = reducer(favourite, { type: 'startDay', day: '2026-12-24' });
    expect(tomorrow).toMatchObject({ spaceId: 'parents', drinks: [] });
    expect(tomorrow.snacks.some(({ eaten }) => eaten)).toBe(false);
    expect(tomorrow.pastDays.at(-1)).toEqual({ date: today, eaten: 1, planned: 2, waterMl: 750 });
    expect(reducer(favourite, { type: 'startDay', day: today })).toBe(favourite);
  });

  it('counts days when the app was not opened', () => {
    const later = reducer(data, { type: 'startDay', day: '2026-12-26' });
    expect(weekLog(later, '2026-12-26').map(({ planned }) => planned)).toEqual([2, 2, 2, 2, 2, 2, 0]);
  });

  it('picks another favourite when it is removed', () => {
    expect(reducer(favourite, { type: 'removeSpace', id: 'parents' })).toMatchObject({ favouriteId: 'office', spaceId: 'office' });
  });
});

describe('snack times', () => {
  const times = (state = data) => state.snacks.map((snack) => snackTime(snack, state.mainMeals));

  it('places snacks halfway between the main meals', () => {
    expect(times()).toEqual(['10:30', '16:30']);
    expect(times(reducer(data, { type: 'setMainMeals', times: { lunch: '12:00' } }))).toEqual(['10:00', '16:00']);
    expect(times(reducer(data, { type: 'setMainMeals', times: { breakfast: '07:00' } }))).toEqual(['10:00', '16:30']);
    expect(times(reducer(data, { type: 'setMainMeals', times: { dinner: '19:15' } }))).toEqual(['10:30', '16:10']);
  });

  it('keeps a time the person picked, until it no longer fits', () => {
    const own = reducer(data, { type: 'setSnackTime', snackId: 'afternoon', time: '17:15' });
    expect(times(reducer(own, { type: 'setMainMeals', times: { lunch: '12:00' } }))).toEqual(['10:00', '17:15']);
    const early = reducer(data, { type: 'setSnackTime', snackId: 'morning', time: '09:00' });
    expect(times(reducer(early, { type: 'setMainMeals', times: { breakfast: '08:30' } }))).toEqual(['09:00', '16:30']);
    expect(times(reducer(early, { type: 'setMainMeals', times: { breakfast: '09:00' } }))).toEqual(['11:00', '16:30']);
    expect(times(reducer(own, { type: 'setMainMeals', times: { dinner: '17:00' } }))).toEqual(['10:30', '15:00']);
    expect(times(reducer(own, { type: 'setSnackTime', snackId: 'afternoon' }))).toEqual(['10:30', '16:30']);
  });

  it('adds breakfast to data saved without it, before a snack time the person picked', () => {
    const old = (lunch: string, ownTime?: string) =>
      upgrade({
        ...data,
        mainMeals: { lunch, dinner: '20:00' },
        snacks: data.snacks.map((snack) => (snack.id === 'morning' ? { ...snack, ownTime } : snack)),
      } as unknown as AppData);
    expect(old('13:00')).toEqual(data);
    expect(old('13:00', '07:30').mainMeals.breakfast).toBe('06:30');
    expect(times(old('13:00', '07:30'))).toEqual(['07:30', '16:30']);
    expect(old('07:00').mainMeals.breakfast).toBe('06:00');
  });

  it('has a night snack only when the person wants one', () => {
    const night = reducer(data, { type: 'setNightSnack', on: true });
    expect(times(night)).toEqual(['10:30', '16:30', '22:00']);
    expect(reducer(night, { type: 'setNightSnack', on: true })).toBe(night);
    expect(reducer(night, { type: 'setNightSnack', on: false }).snacks).toEqual(data.snacks);
    // Always after dinner and before the day ends, however late dinner is.
    for (const dinner of ['21:55', '22:30', '23:30']) {
      const time = times(reducer(night, { type: 'setMainMeals', times: { dinner } })).at(-1) ?? '';
      expect(time > dinner && time < '23:59').toBe(true);
    }
    const eaten = reducer(night, { type: 'eat', snackId: 'afternoon' });
    expect(['20:30', '23:58', '23:59'].map((now) => nextSnack(eaten, now)?.id)).toEqual(['night', 'night', undefined]);
    expect(reducer(eaten, { type: 'startDay', day: '2026-12-24' }).pastDays.at(-1)).toMatchObject({ eaten: 2, planned: 3 });
  });

  it('goes to the next snack that has not been eaten', () => {
    expect(nextSnack(data, '09:00')?.id).toBe('afternoon');
    expect(nextSnack(reducer(data, { type: 'eat', snackId: 'afternoon' }), '09:00')).toBeUndefined();
  });

  const nothingEaten = { ...data, snacks: data.snacks.map((snack) => ({ ...snack, eaten: false })) };
  const { mainMeals, snacks } = nothingEaten;

  it('skips the morning snack at lunch, and the afternoon one at dinner', () => {
    const at = (now: string) => [nextSnack(nothingEaten, now)?.id, ...snacks.map((snack) => isSkipped(snack, mainMeals, now))];
    expect(at('12:59')).toEqual(['morning', false, false]);
    expect(at('13:00')).toEqual(['afternoon', true, false]);
    expect(at('20:00')).toEqual([undefined, true, true]);
    expect(data.snacks.map((snack) => isSkipped(snack, mainMeals, '23:00'))).toEqual([false, true]);
  });

  it('knows what is left of the day once there are no more snacks', () => {
    const morning = reducer(nothingEaten, { type: 'eat', snackId: 'morning' });
    const both = reducer(morning, { type: 'eat', snackId: 'afternoon' });
    expect(snacksOver(both, '18:00')).toEqual({ meal: 'dinner', ateAll: true });
    expect(snacksOver(both, '20:33')).toEqual({ meal: undefined, ateAll: true });
    expect(snacksOver(morning, '20:33')).toEqual({ meal: undefined, ateAll: false });
  });

  it('has no answer after the chosen time, until the next meal or a new reminder', () => {
    const morning = (now: string, minutes = 60, state: AppData = nothingEaten) => state.snacks.map((snack) => isUnanswered(snack, mainMeals, minutes, now))[0];
    expect(['11:29', '11:30', '12:59', '13:00'].map((now) => morning(now))).toEqual([false, true, true, false]);
    expect([morning('11:00', 30), morning('12:29', 120), morning('12:30', 120)]).toEqual([true, false, true]);
    const moved = reducer(nothingEaten, { type: 'moveSnack', snackId: 'morning', to: '11:50' });
    expect([morning('12:49', 60, moved), morning('12:50', 60, moved)]).toEqual([false, true]);
    expect(morning('12:00', 60, reducer(nothingEaten, { type: 'eat', snackId: 'morning' }))).toBe(false);
  });

  it('adds one more food after a skipped snack, from the same space', () => {
    const extra = (state: AppData, now = '16:30', id = 'afternoon') => {
      const snack = state.snacks.find((one) => one.id === id);
      return snack && extraFor(state, snack, ideasFor(state)[0], now);
    };
    // Bananas and peanuts are the suggestion, so something that is neither fruit nor nuts goes first.
    expect(extra(nothingEaten)).toBe('Milk');
    expect(extra(reducer(nothingEaten, { type: 'markMissing', names: ['Milk'] }))).toBe('Apples');
    expect(extra(reducer(nothingEaten, { type: 'chooseSpace', id: 'home' }))).toBe('Milk');
    // Not before the snack is skipped, after it is logged late, for the skipped snack itself, or with the setting off.
    expect(extra(nothingEaten, '12:59')).toBeUndefined();
    expect(extra(reducer(nothingEaten, { type: 'eat', snackId: 'morning' }))).toBeUndefined();
    expect(extra(nothingEaten, '21:00', 'morning')).toBeUndefined();
    expect(extra(reducer(nothingEaten, { type: 'changeSettings', settings: { extraAfterMissed: false } }))).toBeUndefined();
    expect(extra({ ...nothingEaten, foods: [] })).toBeUndefined();
  });

  it('only makes up for the snack just before', () => {
    const night = reducer(nothingEaten, { type: 'setNightSnack', on: true });
    const extra = (state: AppData) => state.snacks.filter(({ id }) => id === 'night').map((snack) => extraFor(state, snack, ideasFor(state)[0], '22:00'))[0];
    expect(extra(night)).toBe('Milk');
    expect(extra(reducer(night, { type: 'eat', snackId: 'afternoon' }))).toBeUndefined();
  });

  it('counts a skipped snack that is logged late', () => {
    const late = reducer(nothingEaten, { type: 'eat', snackId: 'morning' });
    expect(late.snacks.map((snack) => isSkipped(snack, mainMeals, '15:00'))).toEqual([false, false]);
    expect(weekLog(late, today).find(({ date }) => date === today)).toMatchObject({ eaten: 1, planned: 2 });
  });

  it('is time for a meal from 30 minutes before to an hour after', () => {
    const meals = (...times: string[]) => times.map((time) => mealNow(nothingEaten, time));
    expect(meals('07:29', '07:30', '08:59', '09:00')).toEqual([undefined, 'breakfast', 'breakfast', undefined]);
    expect(meals('12:29', '12:30', '13:59', '14:00')).toEqual([undefined, 'lunch', 'lunch', undefined]);
    expect(meals('19:29', '19:30', '20:59', '21:00')).toEqual([undefined, 'dinner', 'dinner', undefined]);
  });

  it('shows a snack planned less than an hour after a meal at its time', () => {
    const early = reducer(nothingEaten, { type: 'setSnackTime', snackId: 'afternoon', time: '13:40' });
    expect(['13:39', '13:40'].map((time) => mealNow(early, time))).toEqual(['lunch', undefined]);
    expect(mealNow(reducer(early, { type: 'eat', snackId: 'afternoon' }), '13:40')).toBe('lunch');
  });

  it('only offers a later reminder that still comes before the meal', () => {
    const later = (now: string) => snacks.map((snack) => laterTime(snack, mainMeals, 20, now));
    expect(later('10:00')).toEqual(['10:50', '16:50']);
    expect(later('12:00')).toEqual(['12:20', '16:50']);
    expect(later('12:45')).toEqual([undefined, '16:50']);
    expect(later('23:50')).toEqual([undefined, undefined]);
  });

  it('adds minutes across the hour and midnight', () => {
    expect(addMinutes('12:50', 20)).toBe('13:10');
    expect(addMinutes('23:50', 20)).toBe('00:10');
  });
});

describe('week and progress', () => {
  it('runs from Monday to Sunday', () => {
    expect(weekOf(today)).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']);
    expect(weekOf('2026-12-27')[0]).toBe('2026-12-21');
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2);
  });

  it('counts snacks and workouts for this week only', () => {
    expect(weekLog(data, today).map(({ eaten }) => eaten)).toEqual([1, 2, 1, 0, 0, 0, 0]);
    expect(workoutsInWeek(data.workouts, today)).toHaveLength(1);
  });

  it('goes back to earlier weeks', () => {
    expect(weekLog(data, today, '2026-12-20').map(({ eaten }) => eaten)).toEqual([0, 0, 2, 1, 2, 2, 0]);
    expect(workoutsInWeek(data.workouts, '2026-12-20')).toHaveLength(2);
  });

  it('keeps the water of each day', () => {
    const tomorrow = reducer(data, { type: 'startDay', day: '2026-12-24' });
    expect(weekLog(tomorrow, '2026-12-24').map(({ waterMl }) => waterMl)).toEqual([1250, 1750, 750, 0, undefined, undefined, undefined]);
  });

  it('puts the area that has waited longest first', () => {
    expect(daysSinceTrained(data, today)[0]).toMatchObject({ area: { id: 'Legs' }, days: 9 });
    expect(daysSinceTrained(data, today).map(({ area }) => area.id)).not.toContain('Cardio');
    expect(daysSinceTrained({ ...data, workouts: [] }, today)).toEqual([]);
  });

  it('adds and removes things to train, and keeps past workouts', () => {
    const added = reducer(data, { type: 'addArea', id: 'swim', name: 'Swimming' });
    expect(offered(added.areas).at(-1)).toEqual({ id: 'swim', name: 'Swimming' });
    const without = reducer(added, { type: 'removeArea', id: 'Legs' });
    expect(offered(without.areas).map(({ id }) => id)).not.toContain('Legs');
    expect(daysSinceTrained(without, today).map(({ area }) => area.id)).not.toContain('Legs');
    expect([without.workouts, without.areas.length]).toEqual([data.workouts, 8]);
    const back = reducer(without, { type: 'addArea', id: 'Legs', name: 'Legs' });
    expect(daysSinceTrained(back, today)[0]?.area.id).toBe('Legs');
  });

  it('always keeps one thing to train', () => {
    const none = data.areas.reduce((state, { id }) => reducer(state, { type: 'removeArea', id }), data);
    expect(offered(none.areas).map(({ id }) => id)).toEqual(['Cardio']);
  });

  it('shows weights from the chosen period', () => {
    expect(recentWeights(data.weights, today, 30)).toHaveLength(4);
    expect(recentWeights(data.weights, today)).toHaveLength(6);
  });

  it('reads weights with a point or a comma', () => {
    expect([parseWeight('70.4'), parseWeight('70,4'), parseWeight('70')]).toEqual([70.4, 70.4, 70]);
    expect(['', '7', '900', '70.45', 'abc'].map(parseWeight)).toEqual(Array(5).fill(undefined));
  });

  it('replaces a weight logged on the same day', () => {
    const once = reducer(data, { type: 'logWeight', weight: { date: today, kg: 71 } });
    const twice = reducer(once, { type: 'logWeight', weight: { date: today, kg: 70.9 } });
    expect(twice.weights).toHaveLength(data.weights.length + 1);
    expect(twice.weights.at(-1)?.kg).toBe(70.9);
  });
});

describe('the line of the day', () => {
  it('fills evenly from one time to the next', () => {
    const times = ['08:00', '10:30', '13:00', '16:30', '20:00'];
    const at = (now: string) => dayProgress(times, now);
    expect(['07:00', '08:00', '09:15', '13:00', '20:00', '23:00'].map(at)).toEqual([0, 0, 0.125, 0.5, 1, 1]);
    expect(dayProgress(['08:00', '08:00', '20:00'], '08:00')).toBe(0.5);
  });
});

describe('the scale of the weight chart', () => {
  it('covers at least 2 kilos', () => {
    expect(weightScale([70, 70.8])).toEqual([70, 71, 72]);
    expect(weightScale([70.2, 72.5])).toEqual([70, 73]);
  });

  it('makes room for the goal, above or below', () => {
    expect(weightScale([70, 70.8], 74)).toEqual([70, 72, 74]);
    expect(weightScale([70, 70.8], 67)).toEqual([66, 71]);
    expect(weightScale([70, 70.8], 70.5)).toEqual([70, 71, 72]);
  });
});
