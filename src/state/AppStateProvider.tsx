import { Toast } from 'radix-ui';
import { useEffect, useReducer, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { i18n } from '../i18n';
import { areaName, categoryName, spaceName } from '../i18n/text';
import { toDay } from '../data/dates';
import { sampleData } from '../data/sample';
import { starterData } from '../data/starter';
import type { AppData } from '../data/types';
import { load, save, signOut, type Saved } from './api';
import { AppStateContext } from './appState';
import styles from './AppStateProvider.module.scss';
import { reducer } from './reducer';
import { checkReminders } from './reminders';
import { createSaver } from './saver';
import { useOnline } from './useOnline';

const newDay = () => ({ type: 'startDay', day: toDay(new Date()) }) as const;

interface AppStateProviderProps {
  /** What the server had when the app opened. */
  saved: Saved;
  onSignedOut: () => void;
  children: ReactNode;
}

export function AppStateProvider({ saved, onSignedOut, children }: AppStateProviderProps) {
  const { t, i18n: { language } } = useTranslation();
  const [data, dispatch] = useReducer(reducer, undefined, () =>
    // While developing, new accounts get made-up data, so there is something to see.
    reducer(saved.data ?? (import.meta.env.DEV ? sampleData() : starterData()), newDay()),
  );
  const [notice, setNotice] = useState({ id: 0, text: '' });
  const notify = (text: string) => {
    setNotice(({ id }) => ({ id: id + 1, text }));
  };

  const [failing, setFailing] = useState(false);
  const isOnline = useOnline();

  const [saver] = useState(() =>
    createSaver({
      load,
      save,
      version: saved.version,
      saved: saved.data ?? undefined,
      onReplace: (newer) => {
        dispatch({ type: 'replace', data: newer });
        dispatch(newDay());
      },
      onFailing: (now) => {
        setFailing(now);
        notify(i18n.t(now ? 'errors.notSaved' : 'errors.savedAgain'));
      },
      onSignedOut,
    }),
  );

  useEffect(() => {
    saver.change(data);
  }, [saver, data]);

  // Tells the server about a new language or time zone. Coming back from the phone's settings can also change what is allowed.
  useEffect(() => {
    const check = () => {
      if (!document.hidden) void checkReminders();
    };
    check();
    document.addEventListener('visibilitychange', check);
    return () => {
      document.removeEventListener('visibilitychange', check);
    };
  }, [language]);

  // The app can stay open overnight, so check the day when it comes back and once a minute.
  useEffect(() => {
    const timer = setInterval(() => {
      dispatch(newDay());
    }, 60_000);
    const showOrHide = () => {
      if (document.hidden) {
        void saver.flush(true);
      } else {
        dispatch(newDay());
        void saver.refresh();
      }
    };
    const online = () => void saver.flush();
    online(); // Saves a new account straight away.
    document.addEventListener('visibilitychange', showOrHide);
    window.addEventListener('online', online);
    return () => {
      clearInterval(timer);
      saver.stop();
      document.removeEventListener('visibilitychange', showOrHide);
      window.removeEventListener('online', online);
    };
  }, [saver]);

  // What is saved does not change with the language, only what the screens get.
  const shown: AppData = {
    ...data,
    spaces: data.spaces.map((one) => ({ ...one, name: spaceName(one) })),
    areas: data.areas.map((area) => ({ ...area, name: areaName(area) })),
    categories: data.categories.map((category) => ({ ...category, name: categoryName(category) })),
    snacks: data.snacks.map((snack) => ({ ...snack, name: t(`snacks.${snack.id}`) })),
  };
  const problem = !isOnline ? 'offline' : failing ? 'saving' : undefined;
  const space = shown.spaces.find(({ id }) => id === data.spaceId);
  if (!space) throw new Error(`Unknown space: ${data.spaceId}`);

  const leave = async () => {
    await saver.flush();
    if (!saver.isSaved()) throw new Error('Not everything is saved');
    await signOut();
    onSignedOut();
  };

  return (
    <AppStateContext value={{ data: shown, space, email: saved.email, dispatch, notify, problem, signOut: leave }}>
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
