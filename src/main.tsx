import './styles/radix.css';
import './styles/global.scss';
import { Theme } from '@radix-ui/themes';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import { Account } from './state/Account';

// Cloudflare also answers on http. Move to the encrypted address before anything is typed.
if (import.meta.env.PROD && location.protocol === 'http:') location.protocol = 'https:';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element');

createRoot(root).render(
  <StrictMode>
    <Theme accentColor="brown" grayColor="sand" radius="full" appearance="light">
      <BrowserRouter>
        <Account>
          <App />
        </Account>
      </BrowserRouter>
    </Theme>
  </StrictMode>,
);
