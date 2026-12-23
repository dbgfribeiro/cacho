import { describe, expect, it } from 'vitest';
import { reducer } from '../state/reducer';
import { sampleData } from './sample';
import type { AppData } from './types';
import { upgrade } from './upgrade';
import { glassLevels, parseBottle, totalMl } from './water';

const data = sampleData('2026-12-23');
const bottle = { kind: 'bottle', ml: 750 } as const;

describe('water', () => {
  it('adds up glasses and bottles, and takes back the last one', () => {
    const after = reducer(data, { type: 'drink', drink: bottle });
    expect([totalMl(data.drinks), totalMl(after.drinks)]).toEqual([750, 1500]);
    expect(reducer(after, { type: 'undoDrink' }).drinks).toEqual(data.drinks);
  });

  it('keeps what was drunk when the bottle changes, and starts again the next day', () => {
    const after = reducer(reducer(data, { type: 'drink', drink: bottle }), { type: 'changeSettings', settings: { bottleMl: 500 } });
    expect(totalMl(after.drinks)).toBe(1500);
    const tomorrow = reducer(after, { type: 'startDay', day: '2026-12-24' });
    expect([tomorrow.drinks, tomorrow.settings.bottleMl]).toEqual([[], 500]);
  });

  it('reads millilitres and litres', () => {
    expect(['750', ' 0.5 ', '0,75', '1', '1.5'].map(parseBottle)).toEqual([750, 500, 750, 1000, 1500]);
    expect(['', '0', '20', '9000', 'big'].map(parseBottle)).toEqual(Array(5).fill(undefined));
  });

  it('fills one glass of the goal after the other', () => {
    expect(glassLevels(0, 1000)).toEqual([0, 0, 0, 0]);
    expect(glassLevels(625, 1000)).toEqual([1, 1, 0.5, 0]);
    expect(glassLevels(3000, 1000)).toEqual([1, 1, 1, 1]);
  });

  it('turns glasses saved by the published version into drinks', () => {
    const { settings, ...rest } = data;
    const oldSettings = { ...settings, waterGoal: undefined };
    const old = { ...rest, drinks: undefined, glasses: 3, settings: oldSettings } as unknown as AppData;
    expect(upgrade(old)).toEqual(data);
    expect(upgrade(data)).toBe(data);
  });

  it('gives the starting workout types to data saved without them', () => {
    expect(upgrade({ ...data, areas: undefined } as unknown as AppData)).toEqual(data);
  });

  it('lets spaces saved with English wording follow the language', () => {
    const spaces = [{ id: 'home', name: 'Home', at: 'at home' }, { id: 'gym', name: 'Gym' }];
    const old = { ...data, spaces } as unknown as AppData;
    expect(upgrade(old)).toEqual({ ...data, spaces: [{ id: 'home', name: 'Home', preset: 'home' }, { id: 'gym', name: 'Gym' }] });
  });
});
