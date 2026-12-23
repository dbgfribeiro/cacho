import { Toast } from 'radix-ui';
import { useEffect, useReducer, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { i18n } from '../i18n';
import { areaName, categoryName, spaceName } from '../i18n/text';
import { toDay } from '../data/dates';
import { sampleData } from '../data/sample';
import { starterData } from '../data/starter';
import type { AppData } from '../data/types';
import { deleteAccount, load, save, signOut } from './api';
import { AppStateContext } from './appState';
import styles from './AppStateProvider.module.scss';
import { track } from './changes';
import { clearLocal, lockLocal, writeLocal, type Start } from './local';
import { checkReminders, forgetPhone } from './reminders';
import { createSaver } from './saver';
import { useLearnedIdeas } from './useLearnedIdeas';
import { useOnline } from './useOnline';

const newDay = () => ({ type: 'startDay', day: toDay(new Date()) }) as const;

interface AppStateProviderProps {
  start: Start;
  onSignedOut: () => void;
  children: ReactNode;
}

export function AppStateProvider({ start, onSignedOut, children }: AppStateProviderProps) {
  const { t, i18n: { language } } = useTranslation();
  const [tracked, dispatch] = useReducer(track, undefined, () => {
    // While developing, new accounts get made-up data, so there is something to see.
    const data = start.data ?? (import.meta.env.DEV ? sampleData() : starterData());
    return track({ data, changes: start.changes }, newDay());
  });
  const { data } = tracked;
  const [notice, setNotice] = useState({ id: 0, text: '' });
  const notify = (text: string) => {
    setNotice(({ id }) => ({ id: id + 1, text }));
  };

  const [failing, setFailing] = useState(false);
  const isOnline = useOnline();
  useLearnedIdeas(data, isOnline, dispatch);

  const [saver] = useState(() =>
    createSaver({
      load,
      save,
      start: { ...start, data: start.data ?? undefined },
      keep: (kept) => {
        writeLocal({ ...kept, email: start.email });
      },
      onBehind: (base, after) => {
        dispatch({ type: 'rebase', base, after });
        dispatch(newDay());
      },
      onFailing: (now) => {
        setFailing(now);
        // Without internet, the message on every tab already says so.
        if (navigator.onLine) notify(i18n.t(now ? 'errors.notSaved' : 'errors.savedAgain'));
      },
      onSignedOut: () => {
        lockLocal();
        onSignedOut();
      },
    }),
  );

  useEffect(() => {
    saver.change(tracked);
  }, [saver, tracked]);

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
    // Saves a new account straight away. When the app opened with what this phone kept, looks for something newer.
    if (start.fresh) online();
    else void saver.refresh();
    document.addEventListener('visibilitychange', showOrHide);
    window.addEventListener('online', online);
    return () => {
      clearInterval(timer);
      saver.stop();
      document.removeEventListener('visibilitychange', showOrHide);
      window.removeEventListener('online', online);
    };
  }, [saver, start]);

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

  const saveAll = async () => {
    await saver.flush();
    if (!saver.isSaved()) throw new Error('Not everything is saved');
  };
  const leave = async () => {
    await saveAll();
    await signOut();
    clearLocal();
    onSignedOut();
  };
  const remove = async () => {
    await saver.flush();
    await deleteAccount();
    await forgetPhone();
    clearLocal();
    onSignedOut();
  };

  return (
    <AppStateContext value={{ data: shown, space, email: start.email, dispatch, notify, problem, saveAll, signOut: leave, deleteAccount: remove }}>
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
