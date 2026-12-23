import { Theme } from '@radix-ui/themes';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CrashedScreen } from './screens/CrashedScreen';
import { Account } from './state/Account';
import { useTheme } from './state/theme';

export function Root() {
  const { shown } = useTheme();
  return (
    <Theme accentColor="brown" grayColor="sand" radius="full" appearance={shown}>
      <ErrorBoundary fallback={<CrashedScreen whole />}>
        <BrowserRouter>
          <Account>
            <App />
          </Account>
        </BrowserRouter>
      </ErrorBoundary>
    </Theme>
  );
}
