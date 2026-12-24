import type { AppData } from '../data/types';
import { forgetIdea, rememberIdea, reducer, type Action } from './reducer';

/** Something the person did, kept until the server has it. */
export interface Change {
  /** Goes up by one each time. */
  n: number;
  day: string;
  action: Action;
}

export interface Tracked {
  data: AppData;
  changes: readonly Change[];
}

/** `rebase` starts again from what the server has, and repeats every change after number `after`. */
export type TrackedAction = Action | { type: 'rebase'; base: AppData; after: number };

export function track(state: Tracked, action: TrackedAction): Tracked {
  if (action.type === 'rebase') return { ...state, data: rebase(action.base, state.changes.filter(({ n }) => n > action.after)) };
  const data = reducer(state.data, action);
  if (data === state.data) return state;
  // Every phone starts the day by itself.
  if (action.type === 'startDay') return { ...state, data };
  return { data, changes: [...state.changes, { n: (state.changes.at(-1)?.n ?? 0) + 1, day: state.data.day, action }] };
}

/** Repeats changes on top of newer data, for example after a day without internet. */
export const rebase = (base: AppData, changes: readonly Change[]) => withoutUndone(changes).reduce(repeat, base);

/** What a change takes back, if anything. */
function undoes({ action: undo, day }: Change, { action, day: before }: Change) {
  if (day !== before) return false;
  if (undo.type === 'undoDrink') return action.type === 'drink';
  return undo.type === 'undoEat' && action.type === 'eat' && action.snackId === undo.snackId;
}

/** A drink or snack that was taken back again never happened. */
function withoutUndone(changes: readonly Change[]) {
  const kept: Change[] = [];
  for (const change of changes) {
    const undone = kept.findLastIndex((before) => undoes(change, before));
    if (undone >= 0) kept.splice(undone, 1);
    else kept.push(change);
  }
  return kept;
}

function repeat(data: AppData, { day, action }: Change): AppData {
  const next = data.day > day ? repeatLate(data, day, action) : reducer(reducer(data, { type: 'startDay', day }), action);
  const exists = (id: string) => next.spaces.some((space) => space.id === id);
  // Another phone may have removed the space this was about.
  if (!exists(next.spaceId) || !exists(next.favouriteId)) return data;
  return next.foods.every(({ spaceId }) => exists(spaceId)) ? next : { ...next, foods: next.foods.filter(({ spaceId }) => exists(spaceId)) };
}

/** The day of the change is over, so what was eaten and drunk goes to that day. */
function repeatLate(data: AppData, date: string, action: Action): AppData {
  const editDay = (edit: (past: AppData['pastDays'][number]) => object, from = data) => ({
    ...from,
    pastDays: data.pastDays.map((past) => (past.date === date ? { ...past, ...edit(past) } : past)),
  });
  switch (action.type) {
    case 'eat':
      return editDay(({ eaten, planned }) => ({ eaten: Math.min(planned, eaten + 1) }), rememberIdea(data, date, action.snackId, action.idea));
    case 'undoEat':
      return editDay(({ eaten }) => ({ eaten: Math.max(0, eaten - 1) }), forgetIdea(data, date, action.snackId));
    case 'drink':
      return editDay(({ waterMl = 0 }) => ({ waterMl: waterMl + action.drink.ml }));
    case 'eatForWorkout':
      return rememberIdea(data, date, action.when, action.idea);
    // These only mattered on that day.
    case 'undoDrink':
    case 'moveSnack':
    case 'hideIdea':
    case 'showIdeas':
    case 'chooseSpace':
      return data;
    default:
      return reducer(data, action);
  }
}
