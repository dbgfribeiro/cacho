import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { starterData } from '../data/starter';
import type { AppData } from '../data/types';
import { ApiError, type Saved } from './api';
import { rebase, track, type Change, type Tracked, type TrackedAction } from './changes';
import { resume, type Kept } from './local';
import { reducer, type Action } from './reducer';
import { createSaver } from './saver';

const start = starterData('2026-12-23');
const drink = (ml: number): Action => ({ type: 'drink', drink: { kind: 'glass', ml } });
const water = (...all: number[]): AppData => all.map(drink).reduce(reducer, start);
const total = (data: AppData | null) => data?.drinks.map(({ ml }) => ml);

/** A pretend server that keeps one version, like the real one, and a phone that uses it. */
function setUp(from: Partial<Kept> = {}) {
  const server: Saved & { offline: boolean; loseAnswer: boolean } = { email: 'ana@example.com', version: 1, data: start, offline: false, loseAnswer: false };
  const save = vi.fn((data: AppData, version: number) => {
    if (server.offline) return Promise.reject(new TypeError('offline'));
    if (version !== server.version) return Promise.reject(new ApiError(409, { ...server }));
    server.data = data;
    server.version += 1;
    if (server.loseAnswer) {
      server.loseAnswer = false;
      return Promise.reject(new TypeError('connection lost'));
    }
    return Promise.resolve(server.version);
  });
  const first = { version: 1, data: start, changes: [], tries: [], ...from };
  const phone: { state: Tracked; kept: Kept } = { state: { data: first.data, changes: first.changes }, kept: first };
  const events = { onFailing: vi.fn(), onSignedOut: vi.fn() };
  const onBehind = vi.fn((base: AppData, after: number) => {
    act({ type: 'rebase', base, after });
  });
  const saver = createSaver({ load: () => Promise.resolve({ ...server }), save, start: first, keep: (kept) => (phone.kept = kept), onBehind, ...events });
  function act(action: TrackedAction) {
    phone.state = track(phone.state, action);
    saver.change(phone.state);
  }
  saver.change(phone.state);
  return { server, save, saver, phone, act, onBehind, ...events };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('saving', () => {
  it('saves quick changes together, and nothing when nothing changed', async () => {
    const { server, save, act, phone } = setUp();
    await vi.advanceTimersByTimeAsync(1000);
    expect(save).not.toHaveBeenCalled();
    // The phone has a copy from the start, for when there is no internet.
    expect(phone.kept.data).toHaveProperty('saves');
    act(drink(1));
    act(drink(2));
    await vi.advanceTimersByTimeAsync(1000);
    expect(save).toHaveBeenCalledTimes(1);
    expect(total(server.data)).toEqual([1, 2]);
  });

  it('keeps trying without a connection, says so once, and saves the latest', async () => {
    const { server, saver, act, onFailing } = setUp();
    server.offline = true;
    act(drink(1));
    await vi.advanceTimersByTimeAsync(25_000);
    act(drink(2));
    expect(onFailing.mock.calls).toEqual([[true]]);
    expect(saver.isSaved()).toBe(false);
    server.offline = false;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(total(server.data)).toEqual([1, 2]);
    expect(saver.isSaved()).toBe(true);
    expect(onFailing.mock.calls).toEqual([[true], [false]]);
  });

  it('carries on when only the answer got lost', async () => {
    const { server, saver, act, onBehind } = setUp();
    server.loseAnswer = true;
    act(drink(1));
    await vi.advanceTimersByTimeAsync(15_000);
    act(drink(2));
    await vi.advanceTimersByTimeAsync(1000);
    expect(total(server.data)).toEqual([1, 2]);
    expect(onBehind).not.toHaveBeenCalled();
    // The second drink came before the phone knew about the first save. Nothing counts twice.
    server.loseAnswer = true;
    act(drink(3));
    await vi.advanceTimersByTimeAsync(1000);
    act(drink(4));
    await vi.advanceTimersByTimeAsync(25_000);
    expect(total(server.data)).toEqual([1, 2, 3, 4]);
    expect(saver.isSaved()).toBe(true);
  });

  it('takes the newer version from another phone, and adds its own changes to it', async () => {
    const { server, saver, act, phone } = setUp();
    server.data = water(7);
    server.version = 5;
    await saver.refresh();
    expect(total(phone.state.data)).toEqual([7]);
    server.data = water(7, 8);
    server.version = 6;
    act(drink(1));
    await vi.advanceTimersByTimeAsync(2000);
    expect(total(server.data)).toEqual([7, 8, 1]);
    expect(total(phone.state.data)).toEqual([7, 8, 1]);
    expect(saver.isSaved()).toBe(true);
  });

  it('asks to sign in again when the session ended', async () => {
    const { save, act, onSignedOut } = setUp();
    save.mockRejectedValueOnce(new ApiError(401));
    act(drink(1));
    await vi.advanceTimersByTimeAsync(1000);
    expect(onSignedOut).toHaveBeenCalledTimes(1);
  });
});

describe('closing the app without internet', () => {
  async function closedOffline(loseAnswer = false) {
    const before = setUp();
    if (loseAnswer) before.server.loseAnswer = true;
    else before.server.offline = true;
    before.act(drink(1));
    before.act({ type: 'logWeight', weight: { date: '2026-12-23', kg: 70 } });
    await vi.advanceTimersByTimeAsync(1000);
    before.saver.stop();
    // What localStorage gives back.
    return { kept: JSON.parse(JSON.stringify(before.phone.kept)) as Kept, server: before.server };
  }

  it('sends the changes the next time, also on top of what another phone did', async () => {
    const { kept } = await closedOffline();
    expect(kept.changes).toHaveLength(2);
    const { server, saver, phone } = setUp(kept);
    server.data = water(7);
    server.version = 4;
    await saver.refresh();
    await vi.advanceTimersByTimeAsync(2000);
    expect([total(server.data), server.data.weights.length]).toEqual([[7, 1], 1]);
    expect(phone.kept).toMatchObject({ version: 5, changes: [], tries: [] });
  });

  it('does not repeat changes that had arrived', async () => {
    const { kept, server: old } = await closedOffline(true);
    const { server, saver } = setUp(kept);
    // Another phone saved after that.
    server.data = reducer(old.data ?? start, drink(9));
    server.version = 3;
    await saver.refresh();
    await vi.advanceTimersByTimeAsync(2000);
    expect(total(server.data)).toEqual([1, 9]);
    expect(saver.isSaved()).toBe(true);
  });

  it('waits for the same person to sign in, and never gives the changes to another', async () => {
    const { kept } = await closedOffline();
    const local = { ...kept, email: 'ana@example.com', locked: true };
    const server = (email: string, version = 3) => ({ email, version, data: water(7) });
    expect(total(resume(server('ana@example.com'), local).data)).toEqual([7, 1]);
    expect(resume(server('rui@example.com'), local)).toMatchObject({ data: water(7), changes: [] });
    // The account was deleted, and made again.
    expect(resume(server('ana@example.com', 0), local).changes).toEqual([]);
    expect(resume({ email: 'ana@example.com', version: 0, data: null }, local)).toMatchObject({ data: null, changes: [] });
  });
});

describe('repeating changes', () => {
  const change = (action: Action, n = 1): Change => ({ n, day: '2026-12-23', action });
  const nextDay = reducer(start, { type: 'startDay', day: '2026-12-24' });

  it('puts what was eaten and drunk on the day it happened', () => {
    const late = rebase(nextDay, [change({ type: 'eat', snackId: 'morning' }), change(drink(500)), change(drink(250)), change({ type: 'undoDrink' })]);
    expect(late.pastDays.at(-1)).toEqual({ date: '2026-12-23', eaten: 1, planned: 2, waterMl: 500 });
    expect([late.snacks.some(({ eaten }) => eaten), late.drinks]).toEqual([false, []]);
    const early = rebase(reducer(start, { type: 'startDay', day: '2026-12-22' }), [{ ...change(drink(250)), day: '2026-12-24' }]);
    expect([early.day, total(early)]).toEqual(['2026-12-24', [250]]);
  });

  it('remembers what was eaten on the day it happened', () => {
    const idea = { id: 'Bananas', foods: ['Bananas'] };
    const eat = change({ type: 'eat', snackId: 'morning', idea });
    const late = rebase(nextDay, [eat]);
    expect(late.eatenIdeas).toEqual([{ date: '2026-12-23', about: 'morning', ...idea }]);
    expect(rebase(late, [change({ type: 'undoEat', snackId: 'morning' })]).eatenIdeas).toEqual([]);
    expect(rebase(nextDay, [change({ type: 'eatForWorkout', when: 'before', idea })]).eatenIdeas).toEqual([{ date: '2026-12-23', about: 'before', ...idea }]);
  });

  it('takes back a snack that was not eaten after all', () => {
    const eat = change({ type: 'eat', snackId: 'morning' });
    const undo = change({ type: 'undoEat', snackId: 'morning' });
    expect(rebase(start, [eat, undo]).snacks.some(({ eaten }) => eaten)).toBe(false);
    const eaten = rebase(start, [eat]);
    expect(rebase(eaten, [undo]).snacks.some((snack) => snack.eaten)).toBe(false);
    // Sent only after that day was over.
    const over = reducer(eaten, { type: 'startDay', day: '2026-12-24' });
    expect(rebase(over, [undo]).pastDays.at(-1)?.eaten).toBe(0);
    expect(rebase(over, [eat, undo]).pastDays.at(-1)?.eaten).toBe(1);
  });

  it('deletes one workout, and only that one, also after the day is over', () => {
    const log = (id: string) => change({ type: 'logWorkout', workout: { id, date: '2026-12-22', time: '18:00', areas: ['Legs'] } });
    const ids = (data: AppData) => data.workouts.map(({ id }) => id);
    const both = rebase(start, [log('a'), log('b')]);
    const remove = change({ type: 'removeWorkout', id: 'a' });
    expect(ids(rebase(both, [remove]))).toEqual(['b']);
    expect(ids(rebase(reducer(both, { type: 'startDay', day: '2026-12-24' }), [remove, remove]))).toEqual(['b']);
    expect(ids(rebase(start, [log('a'), remove]))).toEqual([]);
  });

  it('leaves out what another phone made impossible', () => {
    const elsewhere = [
      change({ type: 'chooseSpace', id: 'gone' }),
      change({ type: 'setFavourite', id: 'gone' }),
      change({ type: 'addFood', id: 'f', spaceId: 'gone', name: 'Bananas' }),
      change({ type: 'addFood', id: 'g', spaceId: 'home', name: 'Apples' }),
    ];
    expect(rebase(start, elsewhere)).toMatchObject({ spaceId: 'home', favouriteId: 'home', foods: [{ id: 'g' }] });
  });
});
