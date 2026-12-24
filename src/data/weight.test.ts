import { describe, expect, it } from 'vitest';
import { reducer } from '../state/reducer';
import { addDays } from './dates';
import { sampleData } from './sample';
import type { AppData, Settings } from './types';
import { weightAdvice, weightTrend } from './weight';

const today = '2026-12-23';
const data = sampleData(today);

/** One weight a week, with the last one today. */
const weekly = (...kilos: number[]): AppData => ({ ...data, weights: kilos.map((kg, i) => ({ date: addDays(today, (i + 1 - kilos.length) * 7), kg })) });
const trend = (...kilos: number[]) => weightTrend(weekly(...kilos), today);
const change = (state: AppData, settings: Partial<Settings>) => reducer(state, { type: 'changeSettings', settings });

describe('the weight trend', () => {
  it('knows when the weight goes up, stays the same or goes down', () => {
    expect(trend(70, 70.2, 70.4, 70.7)).toBeUndefined();
    expect(trend(70, 70.1, 69.9, 70)).toBe('steady');
    expect(trend(70, 69.8, 69.7, 69.5)).toBe('steady');
    expect(trend(70, 69.6, 69.1, 68.6)).toBe('down');
  });

  it('does not change its mind because of one odd weight', () => {
    expect(trend(70, 70, 70, 70.2, 70)).toBe('steady');
    expect(trend(70, 70.3, 70.6, 70.9, 70.7)).toBeUndefined();
  });

  it('says nothing with too few weights, or old ones', () => {
    expect(trend()).toBeUndefined();
    expect(trend(70)).toBeUndefined();
    expect(trend(70, 70)).toBeUndefined();
    const days = (...ago: number[]) => ({ ...data, weights: ago.map((day) => ({ date: addDays(today, -day), kg: 70 })) });
    expect(weightTrend(days(13, 6, 0), today)).toBeUndefined();
    expect(weightTrend(days(14, 6, 0), today)).toBe('steady');
    expect(weightTrend(days(28, 20, 11), today)).toBeUndefined();
    expect(weightTrend(days(60, 50, 0), today)).toBeUndefined();
  });

  it('says nothing once the goal is reached', () => {
    expect(weightTrend(change(weekly(70, 70, 70), { weightGoal: 70 }), today)).toBeUndefined();
    expect(weightTrend(change(weekly(70, 70, 70), { weightGoal: 75 }), today)).toBe('steady');
  });
});

describe('what to do about it', () => {
  const same = weekly(70, 70, 70, 70);

  it('goes one step at a time', () => {
    expect(weightAdvice(same, today)).toBe('more');
    const more = change(same, { alwaysBoost: true });
    expect(weightAdvice(more, today)).toBe('night');
    expect(weightAdvice(reducer(more, { type: 'setNightSnack', on: true }), today)).toBe('help');
    expect(weightAdvice(weekly(70, 69.6, 69.1, 68.6), today)).toBe('down');
  });

  it('stays quiet for three weeks after an answer, unless the weight starts to go down', () => {
    const answered = (date: string, state = same) => weightAdvice(change(state, { weightTip: { about: 'steady', date } }), today);
    expect(answered(today)).toBeUndefined();
    expect(answered(addDays(today, -20))).toBeUndefined();
    expect(answered(addDays(today, -21))).toBe('more');
    expect(answered(today, weekly(70, 69.6, 69.1, 68.6))).toBe('down');
  });
});
