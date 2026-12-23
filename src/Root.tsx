import { Theme } from '@radix-ui/themes';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import { Account } from './state/Account';
import { useTheme } from './state/theme';

export function Root() {
  const { shown } = useTheme();
  return (
    <Theme accentColor="brown" grayColor="sand" radius="full" appearance={shown}>
      <BrowserRouter>
        <Account>
          <App />
        </Account>
      </BrowserRouter>
    </Theme>
  );
}
