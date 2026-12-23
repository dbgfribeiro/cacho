import type { AppData } from '../data/types';
import { upgrade } from '../data/upgrade';
import type { Saved } from './api';
import { rebase, type Change } from './changes';

/** A save that was sent. When the answer got lost, the id tells whether it arrived. */
export interface Try {
  id: string;
  /** The number of the last change in it. */
  upTo: number;
}

/** What this phone keeps, to open and work without internet. */
export interface Kept {
  version: number;
  data: AppData;
  /** What the server does not have yet. */
  changes: readonly Change[];
  tries: readonly Try[];
}

export interface Local extends Kept {
  email: string;
  /** The session ended with changes still to send. They wait for the same person to sign in. */
  locked?: boolean;
}

/** What the app starts with. */
export interface Start extends Omit<Local, 'data' | 'locked'> {
  /** Nothing for a new account. */
  data: AppData | null;
  /** Straight from the server, so there is nothing newer to look for. */
  fresh: boolean;
}

const KEY = 'data';

export function readLocal(): Local | undefined {
  try {
    const local = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Local | null;
    return local ? { ...local, data: upgrade(local.data) } : undefined;
  } catch {
    return undefined;
  }
}

export function writeLocal(local: Local) {
  try {
    localStorage.setItem(KEY, JSON.stringify(local));
  } catch {
    // Storage can be blocked. The app then only works with internet, as before.
  }
}

export function clearLocal() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept.
  }
}

/** The session ended. Keeps only what would be lost. */
export function lockLocal() {
  const local = readLocal();
  if (local && local.changes.length > 0) writeLocal({ ...local, locked: true });
  else clearLocal();
}

/** The last change that arrived, going by the saves the server knows. */
export const arrivedUpTo = (tries: readonly Try[], data: AppData) =>
  Math.max(0, ...tries.filter(({ id }) => data.saves?.includes(id)).map(({ upTo }) => upTo));

/** After signing in: what the server has, with the changes this phone could not send before. */
export function resume(server: Saved, local?: Local): Start {
  const start = { ...server, changes: [], tries: [], fresh: true };
  // A lower version means that the account was deleted and made again.
  if (!server.data || local?.email !== server.email || local.version > server.version) return start;
  const upTo = arrivedUpTo(local.tries, server.data);
  const changes = local.changes.filter(({ n }) => n > upTo);
  return { ...start, changes, data: changes.length > 0 ? rebase(server.data, changes) : server.data };
}
