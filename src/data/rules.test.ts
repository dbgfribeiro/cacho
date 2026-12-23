import { describe, expect, it } from 'vitest';
import { reducer } from '../state/reducer';
import { daysBetween, weekOf } from './dates';
import { addMinutes, closestFirst, favouriteFirst, ideasFor, longestWait, nextSnack, parseWeight, shoppingList, snacksThisWeek, snackTime, workoutsThisWeek } from './rules';
import { pairings } from './pairings';
import { sampleData } from './sample';
import { starterData } from './starter';

const today = '2026-12-23'; // A Wednesday.
const data = sampleData(today);
const titles = (state = data) => ideasFor(state, pairings).map(({ title }) => title);

describe('suggestions', () => {
  it('only uses foods available in the current space', () => {
    expect(titles()[0]).toBe('Banana and some peanuts');
    expect(titles()).not.toContain('Yoghurt and a granola bar');
    expect(titles(reducer(data, { type: 'chooseSpace', id: 'home' }))[0]).toBe('Granola bar and milk');
  });

  it('suggests a food the person added, on its own', () => {
    const added = reducer(data, { type: 'addFood', id: 'x', spaceId: 'office', name: 'Dates' });
    expect(titles(added)).toContain('Dates');
  });

  it('keeps the food that is left when another is missing', () => {
    const without = reducer(data, { type: 'markMissing', names: ['Peanuts'] });
    expect(closestFirst(ideasFor(without, pairings), ['Bananas'])[0]?.title).toBe('Banana and a granola bar');
    const noBananas = reducer(data, { type: 'markMissing', names: ['Bananas'] });
    expect(closestFirst(ideasFor(noBananas, pairings), ['Peanuts'])[0]?.title).toBe('Apple and some peanuts');
  });

  it('has nothing to suggest when a space is empty', () => {
    expect(titles(reducer(data, { type: 'addSpace', id: 'gym', name: 'Gym' }))).toEqual([]);
  });
});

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
    expect(ideasFor(start, pairings)).toEqual([]);
    expect(start.snacks.map((snack) => snackTime(snack, start.mainMeals))).toEqual(['10:30', '16:30']);
    expect(snacksThisWeek(start, today).reduce((sum, { eaten }) => sum + eaten, 0)).toBe(0);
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
    expect(tomorrow).toMatchObject({ spaceId: 'parents', glasses: 0 });
    expect(tomorrow.snacks.some(({ eaten }) => eaten)).toBe(false);
    expect(tomorrow.pastDays.at(-1)).toEqual({ date: today, eaten: 1, planned: 2 });
    expect(reducer(favourite, { type: 'startDay', day: today })).toBe(favourite);
  });

  it('counts days when the app was not opened', () => {
    const later = reducer(data, { type: 'startDay', day: '2026-12-26' });
    expect(snacksThisWeek(later, '2026-12-26').map(({ planned }) => planned)).toEqual([2, 2, 2, 2, 2, 2, 0]);
  });

  it('picks another favourite when it is removed', () => {
    expect(reducer(favourite, { type: 'removeSpace', id: 'parents' })).toMatchObject({ favouriteId: 'office', spaceId: 'office' });
  });
});

describe('snack times', () => {
  const times = (state = data) => state.snacks.map((snack) => snackTime(snack, state.mainMeals));

  it('places snacks around lunch and dinner', () => {
    expect(times()).toEqual(['10:30', '16:30']);
    expect(times(reducer(data, { type: 'setMainMeals', times: { lunch: '12:00' } }))).toEqual(['09:30', '16:00']);
    expect(times(reducer(data, { type: 'setMainMeals', times: { dinner: '19:15' } }))).toEqual(['10:30', '16:10']);
  });

  it('keeps a time the person picked, until it no longer fits', () => {
    const own = reducer(data, { type: 'setSnackTime', snackId: 'afternoon', time: '17:15' });
    expect(times(reducer(own, { type: 'setMainMeals', times: { lunch: '12:00' } }))).toEqual(['09:30', '17:15']);
    expect(times(reducer(own, { type: 'setMainMeals', times: { dinner: '17:00' } }))).toEqual(['10:30', '15:00']);
    expect(times(reducer(own, { type: 'setSnackTime', snackId: 'afternoon' }))).toEqual(['10:30', '16:30']);
  });

  it('goes to the next snack that has not been eaten', () => {
    expect(nextSnack(data)?.id).toBe('afternoon');
    expect(nextSnack(reducer(data, { type: 'eat', snackId: 'afternoon' }))).toBeUndefined();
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
    expect(snacksThisWeek(data, today).map(({ eaten }) => eaten)).toEqual([1, 2, 1, 0, 0, 0, 0]);
    expect(workoutsThisWeek(data.workouts, today)).toHaveLength(1);
  });

  it('points out the area that has waited longest', () => {
    expect(longestWait(data.workouts, today)).toEqual({ area: 'Legs', days: 9 });
    expect(longestWait([], today)).toBeUndefined();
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
