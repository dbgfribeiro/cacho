import type { AppData } from '../data/types';
import { ApiError, type Saved } from './api';

const WAIT = 400;
const RETRY = 10_000;

interface SaverOptions {
  load: () => Promise<Saved>;
  save: (data: AppData, version: number, leaving?: boolean) => Promise<number>;
  /** What the server already has. Leave the data out for a new account, so it is saved straight away. */
  version: number;
  saved?: AppData;
  /** Another phone saved something newer. */
  onReplace: (data: AppData) => void;
  /** Called when saving starts to fail, and again when it works. It keeps trying in between. */
  onFailing: (failing: boolean) => void;
  onSignedOut: () => void;
}

/** Saves changes in the background, one request at a time. */
export function createSaver({ load, save, version, saved, onReplace, onFailing, onSignedOut }: SaverOptions) {
  const state: { version: number; known?: AppData; pending?: AppData; running?: Promise<void>; failing: boolean } = {
    version,
    known: saved,
    failing: false,
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const isSaved = () => !state.pending && !state.running;

  const setFailing = (failing: boolean) => {
    if (failing === state.failing) return;
    state.failing = failing;
    onFailing(failing);
  };

  const later = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => void flush(), ms);
  };

  const replace = (current: Saved, data: AppData) => {
    state.known = data;
    state.version = current.version;
    state.pending = undefined;
    onReplace(data);
  };

  async function send(data: AppData, leaving: boolean) {
    try {
      state.version = await save(data, state.version, leaving);
      setFailing(false);
    } catch (error) {
      const current = error instanceof ApiError ? error.current : undefined;
      if (current?.data) {
        setFailing(false);
        // The same data means it was saved before, but the answer never arrived.
        if (JSON.stringify(current.data) === JSON.stringify(data)) state.version = current.version;
        else replace(current, current.data);
      } else if (error instanceof ApiError && error.status === 401) {
        state.pending = undefined;
        onSignedOut();
      } else {
        state.pending ??= data;
        setFailing(true);
      }
    }
  }

  /** Saves now. Afterwards, `isSaved` says whether it worked. */
  async function flush(leaving = false): Promise<void> {
    clearTimeout(timer);
    if (state.running) {
      await state.running;
      // The request before this one may have failed. Then the retry is already planned.
      return state.failing ? undefined : flush(leaving);
    }
    const data = state.pending;
    if (!data) return;
    state.pending = undefined;
    state.running = send(data, leaving);
    await state.running;
    state.running = undefined;
    if (!isSaved()) later(state.failing ? RETRY : WAIT);
  }

  return {
    change(data: AppData) {
      if (data === state.known) return;
      state.known = data;
      state.pending = data;
      if (!state.failing) later(WAIT);
    },
    flush,
    isSaved,
    /** Picks up changes from another phone, unless this one still has something to save. */
    async refresh() {
      if (!isSaved()) return flush();
      const before = state.version;
      try {
        const current = await load();
        // Something may have changed here while waiting.
        if (current.data && current.version > before && state.version === before && isSaved()) replace(current, current.data);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) onSignedOut();
      }
    },
    stop() {
      clearTimeout(timer);
    },
  };
}
