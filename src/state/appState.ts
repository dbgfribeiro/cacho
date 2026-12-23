import { createContext, use, type Dispatch } from 'react';
import type { AppData, Space } from '../data/types';
import type { Action } from './reducer';

export interface AppState {
  data: AppData;
  /** The current space. */
  space: Space;
  /** The email the person signed in with. */
  email: string;
  dispatch: Dispatch<Action>;
  /** Shows a short message at the top of the screen. */
  notify: (text: string) => void;
  /** Why changes are not being saved right now, if so. */
  problem?: 'offline' | 'saving';
  /** Saves what is left. Fails when there is no connection. */
  saveAll: () => Promise<void>;
  /** Deletes the person and everything about them from the server and this phone. */
  deleteAccount: () => Promise<void>;
  /** Saves what is left, then signs out. Fails when there is no connection. */
  signOut: () => Promise<void>;
}

export const AppStateContext = createContext<AppState | null>(null);

export function useAppState() {
  const state = use(AppStateContext);
  if (!state) throw new Error('useAppState needs an AppStateProvider above it');
  return state;
}

/** Not crypto.randomUUID, which is missing when the app is opened over plain http on a phone. */
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
