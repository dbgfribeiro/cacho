import { describe, expect, it } from 'vitest';
import { reducer } from '../state/reducer';
import { sampleData } from './sample';
import type { AppData } from './types';
import { drinksText, litres, parseBottle, totalMl, upgrade } from './water';

const data = sampleData('2026-12-23');
const glass = { kind: 'glass', ml: 250 } as const;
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

  it('says what was drunk', () => {
    expect([[], [glass], [bottle, bottle], [glass, bottle, glass]].map(drinksText)).toEqual([
      'Nothing yet',
      '1 glass',
      '2 bottles',
      '2 glasses and 1 bottle',
    ]);
  });

  it('reads millilitres and litres', () => {
    expect(['750', ' 0.5 ', '0,75', '1', '1.5'].map(parseBottle)).toEqual([750, 500, 750, 1000, 1500]);
    expect(['', '0', '20', '9000', 'big'].map(parseBottle)).toEqual(Array(5).fill(undefined));
    expect([1500, 1250, 330, 0].map(litres)).toEqual(['1.5', '1.25', '0.33', '0']);
  });

  it('turns glasses saved by the published version into drinks', () => {
    const { settings, ...rest } = data;
    const oldSettings = { ...settings, waterGoal: undefined };
    const old = { ...rest, drinks: undefined, glasses: 3, settings: oldSettings } as unknown as AppData;
    expect(upgrade(old)).toEqual(data);
    expect(upgrade(data)).toBe(data);
  });
});
