import { describe, expect, it } from 'vitest';
import { reducer, type Action } from '../state/reducer';
import { sampleData } from './sample';
import { eveningTime, foodBefore, planFor, trainingNow, workoutIdeas, workoutToFeed } from './training';

const today = '2026-12-23';
const tomorrow = '2026-12-24';
const after = (...actions: Action[]) => actions.reduce(reducer, sampleData(today));
const plan = (time?: string, date = today): Action => ({ type: 'planWorkout', date, time });
const train = (time: string): Action => ({ type: 'logWorkout', workout: { id: 'x', date: today, time, areas: ['Legs'] } });

describe('planning a workout', () => {
  it('asks an hour after dinner, and always before the day ends', () => {
    const at = (dinner: string) => eveningTime({ breakfast: '08:00', lunch: '13:00', dinner });
    expect(['20:00', '22:45', '23:40'].map(at)).toEqual(['21:00', '23:30', '23:30']);
  });

  it('asks once, and any answer is enough', () => {
    expect(trainingNow(after(), '20:59')).toBeUndefined();
    expect(trainingNow(after(), '21:00')).toEqual({ about: 'ask' });
    expect(trainingNow(after(plan(undefined, tomorrow)), '21:00')).toBeUndefined();
    expect(trainingNow(after(plan('18:30', tomorrow)), '21:00')).toMatchObject({ about: 'planned', isToday: false });
    expect(trainingNow(after({ type: 'changeSettings', settings: { askEvening: false } }), '21:00')).toBeUndefined();
  });

  it('shows the plan the next day, then asks if it happened', () => {
    const next = after(plan('18:30', tomorrow), { type: 'startDay', day: tomorrow });
    expect(trainingNow(next, '09:00')).toMatchObject({ about: 'planned', isToday: true, plan: { time: '18:30' } });
    expect(trainingNow(next, '19:29')).toMatchObject({ about: 'planned' });
    expect(trainingNow(next, '19:30')).toEqual({ about: 'did' });
    const no = reducer(next, plan(undefined, tomorrow));
    expect(trainingNow(no, '19:30')).toBeUndefined();
    expect(no.workouts).toHaveLength(3);
    expect(reducer(next, { type: 'startDay', day: '2026-12-25' }).plans).toEqual([]);
  });

  it('ends when the workout is logged', () => {
    expect(planFor(after(plan('18:30'), train('18:40')), today)).toBeUndefined();
  });
});

describe('food around a workout', () => {
  const before = (time: string, data = after()) => foodBefore(data, { date: today, time });

  it('uses the snack or meal that is close enough before asking for more', () => {
    expect(before('18:15')).toEqual({ time: '16:30', about: 'afternoon' });
    expect(before('14:00')).toEqual({ time: '13:00', about: 'lunch' });
    expect(before('19:00')).toEqual({ time: '18:00', about: 'before' });
    expect(before('07:00')).toEqual({ time: '06:00', about: 'before' });
    expect(before('00:30')).toBeUndefined();
    const moved = after({ type: 'moveSnack', snackId: 'afternoon', to: '17:10' });
    expect(before('19:00', moved)).toEqual({ time: '17:10', about: 'afternoon' });
    expect(foodBefore(moved, { date: tomorrow, time: '19:00' })).toEqual({ time: '18:00', about: 'before' });
  });

  it('puts fruit and cereals first before, and protein first after', () => {
    const first = (when: 'before' | 'after') => workoutIdeas({ ...after(), spaceId: 'home' }, when)[0]?.id;
    expect(first('before')).toBe('Yoghurt + Granola bars');
    expect(workoutIdeas(after(), 'before')[0]?.id).toBe('Bananas + Granola bars');
    expect(first('after')).toBe('Yoghurt + Granola bars');
    expect(workoutIdeas({ ...after(), foods: after().foods.filter(({ name }) => name !== 'Granola bars'), spaceId: 'home' }, 'after')[0]?.id).toBe('Bread + Eggs');
  });

  it('is suggested for two hours after, unless a meal comes soon', () => {
    const feeds = (time: string, now: string) => workoutToFeed(after(train(time)), now) !== undefined;
    expect([feeds('17:00', '17:00'), feeds('17:00', '19:00'), feeds('17:00', '19:01'), feeds('17:00', '16:59')]).toEqual([true, true, false, false]);
    expect(feeds('19:15', '19:20')).toBe(false);
    expect(workoutToFeed(after(train('17:00'), { type: 'eatForWorkout', when: 'after' }), '17:30')).toBeUndefined();
  });
});
