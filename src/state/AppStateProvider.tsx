import { Toast } from 'radix-ui';
import { useEffect, useReducer, useState, type ReactNode } from 'react';
import { toDay } from '../data/dates';
import { sampleData } from '../data/sample';
import { AppStateContext } from './appState';
import styles from './AppStateProvider.module.scss';
import { reducer } from './reducer';

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, () => sampleData());
  const [notice, setNotice] = useState({ id: 0, text: '' });

  // The app can stay open overnight, so check the day when it comes back and once a minute.
  useEffect(() => {
    const check = () => {
      dispatch({ type: 'startDay', day: toDay(new Date()) });
    };
    const timer = setInterval(check, 60_000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  const space = data.spaces.find(({ id }) => id === data.spaceId);
  if (!space) throw new Error(`Unknown space: ${data.spaceId}`);

  const notify = (text: string) => {
    setNotice(({ id }) => ({ id: id + 1, text }));
  };

  return (
    <AppStateContext value={{ data, space, dispatch, notify }}>
      <Toast.Provider duration={4000} swipeDirection="up">
        {children}
        {notice.text && (
          <Toast.Root key={notice.id} className={styles.notice}>
            <Toast.Description>{notice.text}</Toast.Description>
          </Toast.Root>
        )}
        <Toast.Viewport className={styles.viewport} />
      </Toast.Provider>
    </AppStateContext>
  );
}
