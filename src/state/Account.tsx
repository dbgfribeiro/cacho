import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Button } from '../components/Button';
import { SignInScreen } from '../screens/SignInScreen';
import { StartScreen } from '../screens/StartScreen';
import { ApiError, load, type Saved } from './api';
import { AppStateProvider } from './AppStateProvider';

type Status = 'loading' | 'failed' | 'signed-out' | Saved;

/** Loads the person's data, or asks them to sign in. */
export function Account({ children }: { children: ReactNode }) {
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
      <StartScreen title="Cacho can't load your data">
        <p>Check your connection and try again.</p>
        <Button onClick={() => void open()}>Try again</Button>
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
