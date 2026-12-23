import './styles/radix.css';
import './styles/global.scss';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './i18n';
import { Root } from './Root';

// Cloudflare also answers on http. Move to the encrypted address before anything is typed.
if (import.meta.env.PROD && location.protocol === 'http:') location.protocol = 'https:';

// Keeps the app on the phone, so it also opens without internet.
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => undefined);

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element');

createRoot(root).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
