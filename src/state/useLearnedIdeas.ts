import { useEffect, useRef, type Dispatch } from 'react';
import { notAsked } from '../data/ideas';
import type { Equipment } from '../data/equipment';
import type { AppData } from '../data/types';
import { askForIdeas } from './api';
import type { Action } from './reducer';

/** People often add a few foods in a row, so it waits for the last one. */
const WAIT = 4000;

/** Asks the server for more ideas when a space has foods or equipment it was never asked about. Without an answer, the app's own rules are enough. */
export function useLearnedIdeas(data: AppData, isOnline: boolean, dispatch: Dispatch<Action>) {
  const tried = useRef<string>(undefined);
  const next = isOnline && !data.needsSetup ? notAsked(data) : undefined;
  const question = next && JSON.stringify(next);

  useEffect(() => {
    if (!question || tried.current === question) return;
    const timer = setTimeout(() => {
      // Once is enough until something changes or the app opens again.
      tried.current = question;
      const { spaceId, foods, equipment } = JSON.parse(question) as { spaceId: string; foods: string[]; equipment: Equipment[] };
      askForIdeas(foods, equipment).then(
        (learned) => {
          dispatch({ type: 'learnIdeas', spaceId, learned });
        },
        () => undefined,
      );
    }, WAIT);
    return () => {
      clearTimeout(timer);
    };
  }, [question, dispatch]);
}
