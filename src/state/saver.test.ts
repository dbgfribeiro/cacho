import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { starterData } from '../data/starter';
import type { AppData } from '../data/types';
import { ApiError, type Saved } from './api';
import { createSaver } from './saver';

const start = starterData('2026-12-23');
const water = (ml: number): AppData => ({ ...start, drinks: [{ kind: 'glass', ml }] });

/** A pretend server that keeps one version, like the real one. */
function setUp() {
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
  const events = { onReplace: vi.fn(), onFailing: vi.fn(), onSignedOut: vi.fn() };
  const saver = createSaver({ load: () => Promise.resolve({ ...server }), save, version: 1, saved: start, ...events });
  return { server, save, saver, ...events };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('saving', () => {
  it('saves quick changes together, and nothing when nothing changed', async () => {
    const { server, save, saver } = setUp();
    saver.change(start);
    await vi.advanceTimersByTimeAsync(1000);
    expect(save).not.toHaveBeenCalled();
    saver.change(water(1));
    saver.change(water(2));
    await vi.advanceTimersByTimeAsync(1000);
    expect(save).toHaveBeenCalledTimes(1);
    expect(server.data?.drinks[0]?.ml).toBe(2);
  });

  it('keeps trying without a connection, says so once, and saves the latest', async () => {
    const { server, saver, onFailing } = setUp();
    server.offline = true;
    saver.change(water(1));
    await vi.advanceTimersByTimeAsync(25_000);
    saver.change(water(2));
    expect(onFailing.mock.calls).toEqual([[true]]);
    expect(saver.isSaved()).toBe(false);
    server.offline = false;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(server.data?.drinks[0]?.ml).toBe(2);
    expect(saver.isSaved()).toBe(true);
    expect(onFailing.mock.calls).toEqual([[true], [false]]);
  });

  it('carries on when only the answer got lost', async () => {
    const { server, saver, onReplace } = setUp();
    server.loseAnswer = true;
    saver.change(water(1));
    await vi.advanceTimersByTimeAsync(15_000);
    saver.change(water(2));
    await vi.advanceTimersByTimeAsync(1000);
    expect(server.data?.drinks[0]?.ml).toBe(2);
    expect(onReplace).not.toHaveBeenCalled();
  });

  it('takes the newer version from another phone', async () => {
    const { server, saver, onReplace } = setUp();
    server.data = water(7);
    server.version = 5;
    await saver.refresh();
    expect(onReplace).toHaveBeenCalledWith(water(7));
    server.data = water(8);
    server.version = 6;
    saver.change(water(1));
    await vi.advanceTimersByTimeAsync(1000);
    expect(onReplace).toHaveBeenLastCalledWith(water(8));
    expect(server.data.drinks[0]?.ml).toBe(8);
  });

  it('asks to sign in again when the session ended', async () => {
    const { save, saver, onSignedOut } = setUp();
    save.mockRejectedValueOnce(new ApiError(401));
    saver.change(water(1));
    await vi.advanceTimersByTimeAsync(1000);
    expect(onSignedOut).toHaveBeenCalledTimes(1);
  });
});
