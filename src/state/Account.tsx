import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { SignInScreen } from '../screens/SignInScreen';
import { StartScreen } from '../screens/StartScreen';
import { ApiError, load } from './api';
import { AppStateProvider } from './AppStateProvider';
import { readLocal, resume, type Start } from './local';

type Status = 'loading' | 'failed' | 'signed-out' | Start;

/** Opens straight away with what this phone kept, also without internet. */
function fromPhone(): Status {
  const local = readLocal();
  return local && !local.locked ? { ...local, fresh: false } : 'loading';
}

/** Loads the person's data, or asks them to sign in. */
export function Account({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<Status>(fromPhone);

  const open = useCallback(async () => {
    try {
      setStatus(resume(await load(), readLocal()));
    } catch (error) {
      setStatus(error instanceof ApiError && error.status === 401 ? 'signed-out' : 'failed');
    }
  }, []);

  const waiting = status === 'loading';
  useEffect(() => {
    if (!waiting) return;
    // Nothing is set before the server answers.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void open();
  }, [open, waiting]);

  if (status === 'loading') return <StartScreen title="Cacho" />;
  if (status === 'signed-out') return <SignInScreen onDone={open} />;
  if (status === 'failed')
    return (
      <StartScreen title={t('errors.cannotLoad')}>
        <p>{t('errors.checkConnection')}</p>
        <Button onClick={() => void open()}>{t('common.tryAgain')}</Button>
      </StartScreen>
    );
  return (
    <AppStateProvider
      start={status}
      onSignedOut={() => {
        setStatus('signed-out');
      }}
    >
      {children}
    </AppStateProvider>
  );
}
