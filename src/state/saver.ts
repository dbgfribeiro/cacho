import type { AppData } from '../data/types';
import { ApiError, type Saved } from './api';
import { newId } from './appState';
import type { Change, Tracked } from './changes';
import { arrivedUpTo, type Kept, type Try } from './local';

const WAIT = 400;
const RETRY = 10_000;
/** How many saves the data remembers, from every phone together. */
const REMEMBER = 20;

interface SaverOptions {
  load: () => Promise<Saved>;
  save: (data: AppData, version: number, leaving?: boolean) => Promise<number>;
  /** Leave the data out for a new account, so it is saved straight away. */
  start: Omit<Kept, 'data'> & { data?: AppData };
  /** Keeps everything on this phone, so nothing is lost when the app closes. */
  keep: (kept: Kept) => void;
  /** The server has something newer. Repeat the changes after this number on top of it. */
  onBehind: (base: AppData, after: number) => void;
  /** Called when saving starts to fail, and again when it works. It keeps trying in between. */
  onFailing: (failing: boolean) => void;
  onSignedOut: () => void;
}

interface Pending {
  data: AppData;
  upTo: number;
}

/** Saves changes in the background, one request at a time. */
export function createSaver({ load, save, start, keep, onBehind, onFailing, onSignedOut }: SaverOptions) {
  const state: {
    version: number;
    known?: AppData;
    changes: readonly Change[];
    /** The last change the server has. */
    savedUpTo: number;
    saves: readonly string[];
    tries: readonly Try[];
    pending?: Pending;
    running?: Promise<void>;
    failing: boolean;
  } = {
    version: start.version,
    known: start.changes.length > 0 ? undefined : start.data,
    changes: start.changes,
    savedUpTo: (start.changes[0]?.n ?? 1) - 1,
    saves: start.data?.saves ?? [],
    tries: start.tries,
    failing: false,
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unsent = () => state.changes.filter(({ n }) => n > state.savedUpTo);
  const isSaved = () => !state.pending && !state.running && unsent().length === 0;

  const setFailing = (failing: boolean) => {
    if (failing === state.failing) return;
    state.failing = failing;
    onFailing(failing);
  };

  const later = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => void flush(), ms);
  };

  const keepAll = () => {
    if (state.known) keep({ version: state.version, data: { ...state.known, saves: state.saves }, changes: unsent(), tries: state.tries });
  };

  /** Moves on from what the server has now. */
  function catchUp(version: number, base: AppData, sent?: Try) {
    const last = base.saves?.at(-1);
    state.savedUpTo = Math.max(state.savedUpTo, arrivedUpTo(state.tries, base));
    state.version = version;
    state.saves = base.saves ?? [];
    state.tries = [];
    // It was saved before, but the answer never arrived.
    if (sent && last === sent.id) {
      keepAll();
      return;
    }
    state.known = base;
    state.pending = undefined;
    keepAll();
    onBehind(base, state.savedUpTo);
  }

  async function send(pending: Pending, leaving: boolean) {
    const before = state.tries.at(-1);
    const attempt = before?.upTo === pending.upTo ? before : { id: newId(), upTo: pending.upTo };
    if (attempt !== before) state.tries = [...state.tries, attempt];
    keepAll();
    const saves = [...state.saves, attempt.id].slice(-REMEMBER);
    try {
      state.version = await save({ ...pending.data, saves }, state.version, leaving);
      state.saves = saves;
      state.savedUpTo = Math.max(state.savedUpTo, pending.upTo);
      state.tries = [];
      keepAll();
      setFailing(false);
    } catch (error) {
      const current = error instanceof ApiError ? error.current : undefined;
      if (current?.data) {
        setFailing(false);
        catchUp(current.version, current.data, attempt);
      } else if (error instanceof ApiError && error.status === 401) {
        state.pending = undefined;
        onSignedOut();
      } else {
        state.pending ??= pending;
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
    const { pending } = state;
    if (!pending) return;
    state.pending = undefined;
    state.running = send(pending, leaving);
    await state.running;
    state.running = undefined;
    // TypeScript cannot see that sending may have set it again.
    if ((state as { pending?: Pending }).pending) later(state.failing ? RETRY : WAIT);
  }

  return {
    change({ data, changes }: Tracked) {
      state.changes = changes;
      const upTo = changes.at(-1)?.n ?? 0;
      if (data === state.known) {
        // What was left to repeat made no difference.
        if (!state.pending && !state.running) state.savedUpTo = Math.max(state.savedUpTo, upTo);
        keepAll();
        return;
      }
      state.known = data;
      state.pending = { data, upTo };
      keepAll();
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
        if (current.data && current.version > before && state.version === before && isSaved()) catchUp(current.version, current.data);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) onSignedOut();
      }
    },
    stop() {
      clearTimeout(timer);
    },
  };
}
