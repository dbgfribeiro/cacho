import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../components/Button';
import { SignInScreen } from '../screens/SignInScreen';
import { StartScreen } from '../screens/StartScreen';
import { ApiError, load, type Saved } from './api';
import { AppStateProvider } from './AppStateProvider';

type Status = 'loading' | 'failed' | 'signed-out' | Saved;

/** Loads the person's data, or asks them to sign in. */
export function Account({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<Status>('loading');

  const open = useCallback(async () => {
    try {
      setStatus(await load());
    } catch (error) {
      setStatus(error instanceof ApiError && error.status === 401 ? 'signed-out' : 'failed');
    }
  }, []);

  useEffect(() => {
    // Nothing is set before the server answers.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void open();
  }, [open]);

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
      saved={status}
      onSignedOut={() => {
        setStatus('signed-out');
      }}
    >
      {children}
    </AppStateProvider>
  );
}
